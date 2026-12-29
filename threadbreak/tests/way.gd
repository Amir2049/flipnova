extends "res://tests/duel.gd"
# godot --headless --path . -s tests/way.gd   : THE WAY TO HIM (sim/way.gd): how it is built, each beat by itself, somebody goes all of it, and one button does not
#   -- go RUNS LATE SLOPPY EASE [trace]
const W0 := 5; const MOST := 240.0
var y
func on_way(k := 0, ease := 1) -> void: fresh(W0 + k, ease, false); y = s.way
func at_x(x: float, fl: float) -> void: p.p = Vector2(x, fl + T.HY + 0.01); p.prev = p.p; p.v = Vector2.ZERO; p.ground = true; p.safe = 0.0
func reach(dash: bool) -> Vector2:      # how far and how high he really gets on flat ground, measured with his own body
	var w2 = World.new(); w2.kill_y = -99; w2.box(-50, 200, -2, 0); var q = Player.new(); q.w = w2; q.spawn(Vector2(0, 0)); w2.me = q; for i in 60: q.tick(press({"x": 1.0}), T.DT); w2.tick(T.DT)
	var x0: float = q.p.x; var top := 0.0; q.tick(press({"x": 1.0, "jump": true, "jump_p": true}), T.DT); var t := 0
	while (not q.ground or t < 5) and t < 400: q.tick(press({"x": 1.0, "jump": true, "dash_p": dash and t == 40}), T.DT); w2.tick(T.DT); top = maxf(top, q.p.y - T.HY); t += 1
	return Vector2(q.p.x - x0, top)
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var Y = load("res://sim/way.gd"); if Y == null: print("FAIL sim/way.gd is not there"); quit(1); return
	if a.size() and a[0] == "go": _goes(int(a[1]), float(a[2]), int(a[3]), int(a[4]), a.size() > 5); return
	# --- how it is built
	ok(Y.BEATS[0].type == "teach", "it opens by teaching"); ok(Y.BEATS[-1].type == "climax" and Y.BEATS[-2].type == "rest", "and rests before the climax"); var row := 0; var bad := 0
	for b in Y.BEATS: row = row + 1 if b.loud >= 0.7 else 0; bad += int(row > 2)
	ok(bad == 0, "never more than two loud beats in a row"); var r := reach(false); var rd := reach(true); print("     measured: jump %.1f m far %.1f high, with a dash %.1f m" % [r.x, r.y, rd.x]); var far := 0; var F: Array = Y.ROOFS + Y.TOWER.floors; F.sort_custom(func(u, v): return u[0] < v[0])
	for i in range(1, F.size()):
		var gap: float = F[i][0] - F[i - 1][1]; var up: float = F[i][2] - F[i - 1][2]; var rings: Array = Y.RINGS.filter(func(q): return q[0] > F[i - 1][1] - 3.0 and q[0] < F[i][0] + 3.0)
		if rings.is_empty():
			if gap > r.x * 0.72 or up > r.y * 0.8: far += 1; print("     too far: %s to %s (%.1f m, up %.1f)" % [F[i - 1], F[i], gap, up])
		else:
			var last := float(F[i - 1][1])
			for q in rings: far += int(q[0] - last > 13.5); last = q[0]
			if F[i][0] - last > 12.0: far += 1; print("     landing too far from the ring %s" % [F[i]])
	ok(far == 0, "every gap can be done with room to spare")
	# --- it begins: nothing hurts, he is not there
	on_way(); ok(y.on and p.p.x < -690.0, "it begins far away from him (x %.0f)" % p.p.x); run(12.0); ok(p.hearts == p.most and s.lines.is_empty(), "whoever stands and looks is left alone"); ok(s.targets().is_empty() and s.mark(p).is_empty(), "SEVER is not in reach"); ok(p.wv.on(), "the living thread works here")
	# --- the first of them, alone; it is hit, caught, thrown
	on_way(1); at_x(-545.0, 1.0); run(2.5); ok(w.puppets.alive().size() == 1, "the first offcut stands alone"); var q = w.puppets.alive()[0]; at_x(q.p.x - 1.6, 1.0); p.face = 1.0; var hp: float = q.hp; run(0.4, hit()); ok(q.hp < hp, "a blow reaches it (%.0f -> %.0f)" % [hp, q.hp])
	on_way(1); at_x(-541.0, 1.0); run(0.5); at_x(w.puppets.alive()[0].p.x - 3.0, 1.0); run(0.5, {"thread": true, "thread_p": true}); ok(got("snare") == 1, "THREAD takes hold of it"); on_way(1); at_x(-541.0, 1.0); run(5.0); ok(got("hurt") >= 1, "who only stands there is struck by it")
	# --- his line on the street, and the bridge
	on_way(1); at_x(-484.0, 2.0); run(0.3, {"x": 1.0}); ok(s.lines.size() > 0 and got("cut_tell") > 0, "he draws lines across the street"); ok(s.lines.all(func(c): return c.for_ >= 0.7), "long enough to see them"); at_x(-455.0, 2.0); run(2.6); ok(got("bridge") == 1 and not y.bridge.on, "the bridge is cut and falls"); run(2.0); ok(p.hearts > 0 and not p.dead, "falling with it kills nobody")
	# --- a fall gives him back
	on_way(); at_x(-606.0, 0.5); p.p.x = -601.0; run(3.0); ok(got("toss") >= 1 and p.ground and p.hearts == p.most, "a fall: his thread gives him back, no heart gone")
	# --- the tower
	on_way(3); at_x(-291.0, 3.0); run(0.5, {"x": 1.0}); ok(got("tower_go") == 1, "the tower begins to fall"); run(9.0); ok(got("hurt") >= 1, "who waits is caught by it"); ok(got("tower_bit") >= 1, "and the floors behind him are gone"); on_way(3); at_x(-291.0, 3.0); run(0.5, {"x": 1.0}); w.again(p.check); ok(y.bits.all(func(b): return b.on) and not y.falling, "again: it stands there whole")
	# --- three waves behind his line
	on_way(4); at_x(-158.0, 2.0); run(1.0); ok(y.gate.on and w.puppets.alive().size() >= 1, "his line shuts the roof, the first wave is there"); var waves := 0
	for i in 40:
		run(0.4); if w.puppets.alive().is_empty() and not y.gate.on: break
		for z in w.puppets.alive(): if z.st != "come": w.puppets._fell(z, "test", z.p); z.st = "gone"; z.done = true
	for e in seen: waves += int(e.type == "wave")
	ok(waves == 3 and not y.gate.on, "three waves, then the line is gone (%d)" % waves); ok(got("gate_open") == 1, "and it says so")
	# --- his shadow
	on_way(5); run(1.0, {"x": 1.0}); at_x(-104.0, 1.0); run(0.5); ok(y.shade and got("shade") == 1, "his shadow steps out"); ok(s.targets().size() == 1 and h.HP < 400.0, "it can be struck and has little strength (%.0f)" % h.HP); run(12.0); var ks := {}; for e in seen: if e.type == "tell": ks[e.k] = true
	ok(ks.size() >= 2 and ks.keys().all(func(k): return k in ["snip", "lunge", "drop", "riposte", "rise"]), "it knows only the first of his strokes: %s" % [ks.keys()]); on_way(5); at_x(-104.0, 1.0); run(0.5); h.hp = 1.0; s.weigh(100.0); p.p.x = h.p.x - 3.0; run(0.5); run(0.5, hit(), "rain_go"); run(4.0); ok(got("shade_down") == 1 and not y.shade and y.on, "beaten it is gone, the way goes on"); ok(s.act.is_empty() and s.at == 0, "and nothing of the duel was turned")
	# --- him
	on_way(6); at_x(-28.0, 2.5); ok(y.on, "the quiet roof"); at_x(-15.0, 3.6); run(0.2, {"x": 1.0}); ok(not y.on and got("arrive") == 1 and s.at == 0, "on his roof the duel has begun, no cut, no loading"); ok(h.hp == h.HP and h.HP > 700.0, "he has all his strength"); var x0: float = h.p.x; run(2.0); ok(absf(h.p.x - x0) < 0.5 and p.p.x < -10.0, "he waits until you come (x %.1f)" % p.p.x); at_x(-1.0, 0.0); run(4.0); ok(absf(h.p.x - x0) > 0.5 or h.st == "swing", "then he comes")
	ok(s.rank(0) > s.rank(W0 + 6) and s.rank(W0) == 0 and s.rank(4) == 11, "what comes later counts as later"); for k in 7: on_way(k); ok(y.on and p.ground == p.ground and w.floor_under(p.p.x, p.p.y) > p.p.y - 1.2, "from checkpoint %d he stands on something" % k)
	# --- one button, and somebody who can
	for k in ["right", "right_hit", "right_dash", "hop"]: var z := blind_way(k); ok(not z.done, "%s alone: comes to x %.0f, not to him" % [k, z.x])
	for e in 3: var g := go(0.10, 14, e, 3 + e); ok(g.done, "somebody 0.10 s late, one press in 14 forgotten, %s: %.0f s, %d lives, hurt %s" % [["CALM", "FAIR", "FIERCE"][e], g.t, g.deaths, g.hurts])
	var u := go(0.05, 0, 1, 2); var v := go(0.05, 0, 1, 2); ok(u.t == v.t, "the same buttons, the same way (%.1f s)" % u.t)
	print("%d checks, %d failed" % [n, fails]); quit(fails)

func blind_way(k: String) -> Dictionary:
	on_way(); var t := 0.0; var x := -999.0
	while t < 150.0 and y.on and not p.dead:
		var q := fmod(t, 0.7); var o := {"x": 1.0}
		match k:
			"right_hit": o.merge(hit({"hit_p": fmod(t, 0.3) < T.DT}))
			"right_dash": o.merge({"dash_p": fmod(t, 0.5) < T.DT})
			"hop": o.merge({"jump": q < 0.35, "jump_p": q < T.DT, "hit": true, "hit_p": fmod(t, 0.3) < T.DT})
		step(press(o)); t += T.DT; x = maxf(x, p.p.x)
	return {"done": not y.on, "x": x}
func go(late: float, sloppy: int, ease: int, sd: int, trace := false) -> Dictionary:
	on_way(0, ease); var b = load("res://sim/pilot_duel.gd").new(); b.w = w; b.pl = p; b.react = late; b.sloppy = sloppy; b.rng.seed = sd; s.rng.seed = sd; var t := 0.0; var hurts := {}; var deaths := 0; var marks := []; var c := {}; var was: float = p.p.x; var slow := 0.0; var worst := [0.0, 0.0]
	while t < MOST and y.on:
		var ev := step(b.input(T.DT)); t += T.DT
		if p.p.x > was + 1.0:
			if slow > worst[0]: worst = [slow, p.p.x]
			was = p.p.x; slow = 0.0
		slow += T.DT
		for e in ev:
			c[e.type] = c.get(e.type, 0) + 1; if e.type == "hurt": hurts[e.why] = hurts.get(e.why, 0) + 1
			if trace and e.type in ["hurt", "die", "toss", "tower_go", "tower_end", "wave", "gate_open", "shade", "shade_down", "bridge", "arrive", "cleared"]: print("   %6.1f s  x %6.1f y %5.1f  %s %s" % [t, p.p.x, p.p.y, e.type, e.get("why", "")])
		for k in w.checks.size(): if s.rank(k) > s.rank(p.check) and s.reached(k, p): p.check = k; marks.append("%d@%.0f" % [k, t])
		if p.dead and p.dead_t > T.RETRY: deaths += 1; w.again(p.check); p.spawn(w.checks[p.check]); b.hist.clear()
	return {"t": t, "done": not y.on, "hurts": hurts, "deaths": deaths, "marks": marks, "c": c, "x": p.p.x, "worst": worst}
func _goes(runs: int, late: float, sloppy: int, ease: int, trace: bool) -> void:
	var won := 0; var t := 0.0; for i in runs: var r := go(late, sloppy, ease, 11 + i * 7, trace); won += int(r.done); t += r.t; print("there %s  %.0f s  x %.0f  lives %d  hurt %s  falls %d  felled %d  marks %s  longest stop %.0f s at %.0f" % [r.done, r.t, r.x, r.deaths, r.hurts, r.c.get("toss", 0), r.c.get("pup_down", 0), r.marks, r.worst[0], r.worst[1]])
	print("EASE %d LATE %.2f: %d of %d, %.0f s" % [ease, late, won, runs, t / runs]); quit(0)
