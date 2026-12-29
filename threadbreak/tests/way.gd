extends "res://tests/duel.gd"
# godot --headless --path . -s tests/way.gd   : THE WAY TO HIM (sim/way.gd): how it is built, each beat by itself, somebody goes all of it, and one button does not. His shears by themselves: tests/jaws.gd
#   -- go RUNS LATE SLOPPY EASE [trace]
const W0 := 5; const MOST := 170.0
var y
func on_way(k := 0, ease := 1) -> void: fresh(W0 + k, ease, false); y = s.way
func at_(x: float, fl: float) -> void: p.p = Vector2(x, fl + T.HY + 0.01); p.prev = p.p; p.v = Vector2.ZERO; p.ground = true; p.safe = 0.0
func reach(dash: bool) -> Vector2:      # how far and how high he really gets on flat ground, measured with his own body
	var w2 = World.new(); w2.kill_y = -99; w2.box(-50, 200, -2, 0); var q = Player.new(); q.w = w2; q.spawn(Vector2(0, 0)); w2.me = q; for i in 60: q.tick(press({"x": 1.0}), T.DT); w2.tick(T.DT)
	var x0: float = q.p.x; var top := 0.0; q.tick(press({"x": 1.0, "jump": true, "jump_p": true}), T.DT); var t := 0
	while (not q.ground or t < 5) and t < 400: q.tick(press({"x": 1.0, "jump": true, "dash_p": dash and t == 40}), T.DT); w2.tick(T.DT); top = maxf(top, q.p.y - T.HY); t += 1
	return Vector2(q.p.x - x0, top)
func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() and a[0] == "go": _goes(int(a[1]), float(a[2]), int(a[3]), int(a[4]), a.size() > 5); return
	if a.size() and a[0] == "able": _able(); return
	var Y = load("res://sim/way.gd")
	# --- how it is built
	ok(Y.BEATS[0].type == "teach", "it opens by teaching"); ok(Y.BEATS[-1].type == "climax" and Y.BEATS[-2].type == "rest", "and rests before the climax"); var row := 0; var bad := 0
	for b in Y.BEATS: row = row + 1 if b.loud >= 0.7 else 0; bad += int(row > 2)
	ok(bad == 0, "never more than two loud beats in a row"); var r := reach(false); var rd := reach(true); print("     measured: jump %.1f m far %.1f high, with a dash %.1f m" % [r.x, r.y, rd.x]); var far := 0
	for i in range(1, Y.ROAD.size()):
		var u: Array = Y.ROAD[i - 1]; var v: Array = Y.ROAD[i]; if v[0] in ["bridge", "hall", "lift", "f1", "last"]: continue
		var gap: float = maxf(0.0, maxf(v[1] - u[2], u[1] - v[2])); var h_: float = v[3] - u[3]; var L: Array = v[5].map(func(q): return Vector2(Y.RINGS[q][0], Y.RINGS[q][1]))
		if L.is_empty():
			if gap > r.x * 0.75 or h_ > r.y * 0.85: far += 1; print("     too far: %s to %s (%.1f m, up %.1f)" % [u[0], v[0], gap, h_])
		else:
			var from := Vector2(clampf(L[0].x, u[1] + 0.3, u[2] - 0.3), u[3] + T.HY + 0.8)
			for q in L: if q.distance_to(from) > T.REACH: far += 1; print("     ring too far: %s to %s (%.1f m)" % [u[0], v[0], q.distance_to(from)])
			else: from = q + Vector2(signf(v[1] - u[1]) * 5.0, -6.0)
	ok(far == 0, "every step can be done with room to spare")
	# --- it begins: nothing hurts, he is not there
	on_way(); ok(y.on and p.p.x < -340.0, "it begins far away from him (x %.0f)" % p.p.x); run(10.0); ok(p.hearts == p.most and s.lines.is_empty(), "whoever stands and looks is left alone"); ok(s.targets().is_empty() and s.mark(p).is_empty(), "SEVER is not in reach"); ok(p.wv.on(), "the living thread works here")
	# --- 0: he sees them cut, and what falls is his step
	on_way(); at_(-282.0, 0.5); ok(not y.road.load.on, "no step yet"); run(4.0); ok(got("cord") == 1 and y.road.load.on, "they cut a rope while he looks, the load lies there"); ok(p.hearts == p.most, "and nobody was hurt")
	# --- 4: the bridge
	on_way(2); at_(-143.2, 2.0); run(5.0); ok(y.road.bridge.on and got("bridge") == 1, "whoever runs to the edge and looks over it has the rope cut beside him"); on_way(2); at_(-160.0, 2.0); p.safe = 99.0; run(5.0); ok(not y.road.bridge.on and got("jaw_shut") >= 1, "far from the rope they cut only air")
	# --- 5: his shadow
	on_way(3); at_(-116.0, 2.0); run(0.5); ok(y.shade and got("shade") == 1, "his shadow steps out"); ok(s.targets().size() == 1 and h.HP < 400.0, "it can be struck and has little strength (%.0f)" % h.HP); run(12.0); var ks := {}; for e in seen: if e.type == "tell": ks[e.k] = true
	ok(ks.size() >= 2 and ks.keys().all(func(k): return k in ["snip", "lunge", "drop", "riposte", "rise"]), "it knows only the first of his strokes: %s" % [ks.keys()]); on_way(3); at_(-116.0, 2.0); run(0.5); ok(y.jaws.find("lift").on == false, "no shears in the hall while it fights"); h.hp = 1.0; s.weigh(100.0); p.p.x = h.p.x - 3.0; run(0.5); run(0.5, hit(), "rain_go"); run(4.0); ok(got("shade_down") == 1 and not y.shade and y.on, "beaten it is gone, the way goes on"); ok(s.act.is_empty() and s.at == 0, "and nothing of the duel was turned")
	# --- 6: the lift
	on_way(3); y.beaten = true; y.jaws.find("lift").on = true; at_(-99.0, 2.35); p.safe = 9.0; run(7.0); ok(y.free and p.p.y > 20.0, "the rope cut, the weight falls, he is carried up (y %.1f)" % p.p.y); on_way(3); y.beaten = true; y.jaws.find("lift").on = true; at_(-103.0, 2.0); p.safe = 9.0; run(4.0); at_(-108.0, 2.0); run(4.0); ok(y.free and y.road.lift.r.end.y < 3.0, "cut without him it waits for him below"); at_(-97.0, 2.35); run(3.5); ok(p.p.y > 20.0, "and takes him up when he steps on")
	# --- 8: the weight
	on_way(4); at_(-100.5, 26.5); y.stop = 13; run(0.2); ok(w.puppets.alive().size() == 2, "two of them under the weight"); for z in w.puppets.alive(): z.p.x = -94.0
	y.jaws.rope("weight").on = false; y._cut({"what": "weight", "p": Vector2.ZERO}); run(1.0); ok(w.puppets.alive().is_empty() and got("weight") == 1, "it falls on them")
	# --- 10: the storeys
	on_way(5); run(1.0); ok(not y.falling, "above there is peace"); p.p.x = -114.0; run(0.3); ok(got("tower_go") == 1, "who leaves it hears the tower go"); run(7.0); ok(got("storey") >= 2 and got("toss") >= 1, "who waits is caught by it"); w.again(p.check); ok(y.order[14].on and not y.falling, "again: it stands there whole")
	# --- 11, 12: the last cable, and down
	on_way(4); at_(-117.0, 24.4); run(0.3); ok(y.rings[4].on and not y.rings[5].on, "over the gap to the next floor only the ring he needs is there"); at_(-108.0, 26.5); run(0.3); ok(y.rings[5].on and not y.rings[4].on, "on that floor the next one"); 	on_way(5); y.stop = 21; y.cuts["tower"] = 0.0; y.falling = true; y.front = 45.0; at_(-96.0, 53.5); p.safe = 9.0; run(4.0); ok(got("top_go") == 1, "he cuts the last cable himself"); run(7.0); ok(got("top_end") == 1 and p.ground and p.p.y < 5.0 and p.p.x > -70.0, "and he has ridden the top of the tower down (x %.0f y %.1f)" % [p.p.x, p.p.y]); ok(p.hearts > 0, "alive")
	# --- him
	on_way(6); at_(-28.0, 2.5); ok(y.on, "the quiet roof"); at_(-15.0, 3.6); run(0.2, {"x": 1.0}); ok(not y.on and got("arrive") == 1 and s.at == 0, "on his roof the duel has begun, no cut, no loading"); ok(h.hp == h.HP and h.HP > 700.0, "he has all his strength"); var x0: float = h.p.x; run(2.0); ok(absf(h.p.x - x0) < 0.5 and p.p.x < -10.0, "he waits until you come (x %.1f)" % p.p.x); at_(-1.0, 0.0); run(4.0); ok(absf(h.p.x - x0) > 0.5 or h.st == "swing", "then he comes")
	ok(s.rank(0) > s.rank(W0 + 6) and s.rank(W0) == 0 and s.rank(4) == 11, "what comes later counts as later"); for k in 7: on_way(k); ok(y.on and w.floor_under(p.p.x, p.p.y) > p.p.y - 1.2, "from checkpoint %d he stands on something" % k)
	print("%d checks, %d failed" % [n, fails]); quit(fails)
## one button, and somebody who can
func _able() -> void:
	for k in ["right", "right_hit", "right_dash", "hop"]: var z := blind_way(k); ok(not z.done and z.stop < 10, "%s alone: comes to place %d, not to him" % [k, z.stop])
	for e in 3: var g := go(0.10, 14, e, 3 + e); ok(g.done, "somebody 0.10 s late, one press in 14 forgotten, %s: %.0f s, %d lives, hurt %s, place %d" % [["CALM", "FAIR", "FIERCE"][e], g.t, g.deaths, g.hurts, g.stop])
	var u := go(0.05, 0, 1, 2); var v := go(0.05, 0, 1, 2); ok(u.t == v.t, "the same buttons, the same way (%.1f s)" % u.t); print("%d checks, %d failed" % [n, fails]); quit(fails)

func blind_way(k: String) -> Dictionary:
	on_way(); var t := 0.0; var x := -999.0; var far_ := 0
	while t < 150.0 and y.on and not p.dead:
		var q := fmod(t, 0.7); var o := {"x": 1.0}
		match k:
			"right_hit": o.merge(hit({"hit_p": fmod(t, 0.3) < T.DT}))
			"right_dash": o.merge({"dash_p": fmod(t, 0.5) < T.DT})
			"hop": o.merge({"jump": q < 0.35, "jump_p": q < T.DT, "hit": true, "hit_p": fmod(t, 0.3) < T.DT})
		step(press(o)); t += T.DT; x = maxf(x, p.p.x); far_ = maxi(far_, y.stop)
	return {"done": not y.on, "x": x, "stop": far_}
func go(late: float, sloppy: int, ease: int, sd: int, trace := false) -> Dictionary:
	on_way(0, ease); var b = load("res://sim/pilot_duel.gd").new(); b.w = w; b.pl = p; b.react = late; b.sloppy = sloppy; b.rng.seed = sd; s.rng.seed = sd; var t := 0.0; var hurts := {}; var deaths := 0; var marks := []; var c := {}; var was: int = y.stop; var slow := 0.0; var worst := [0.0, 0.0]
	while t < MOST and y.on:
		var ev := step(b.input(T.DT)); t += T.DT
		if y.stop > was:
			if slow > worst[0]: worst = [slow, y.stop]
			was = y.stop; slow = 0.0
		slow += T.DT
		for e in ev:
			c[e.type] = c.get(e.type, 0) + 1; if e.type == "hurt": hurts[e.why] = hurts.get(e.why, 0) + 1
			if trace and e.type in ["hurt", "die", "toss", "tower_go", "top", "top_go", "top_end", "storey", "shade", "shade_down", "bridge", "load", "lift", "lift_top", "weight", "arrive", "cleared", "cord", "thread_cut", "hoist"]: print("   %6.1f s  x %6.1f y %5.1f  %s %s" % [t, p.p.x, p.p.y, e.type, e.get("why", "")])
		for k in w.checks.size(): if s.rank(k) > s.rank(p.check) and s.reached(k, p): p.check = k; marks.append("%d@%.0f" % [k, t])
		if p.dead and p.dead_t > T.RETRY: deaths += 1; w.again(p.check); p.spawn(w.checks[p.check]); b.hist.clear()
	return {"t": t, "done": not y.on, "hurts": hurts, "deaths": deaths, "marks": marks, "c": c, "x": p.p.x, "stop": y.stop, "worst": worst}
func _goes(runs: int, late: float, sloppy: int, ease: int, trace: bool) -> void:
	var won := 0; var t := 0.0; for i in runs: var r := go(late, sloppy, ease, 11 + i * 7, trace); won += int(r.done); t += r.t; print("there %s  %.0f s  stop %d  lives %d  hurt %s  falls %d  felled %d  marks %s  longest stop %.0f s before place %d" % [r.done, r.t, r.stop, r.deaths, r.hurts, r.c.get("toss", 0), r.c.get("pup_down", 0), r.marks, r.worst[0], r.worst[1]])
	print("EASE %d LATE %.2f: %d of %d, %.0f s" % [ease, late, won, runs, t / runs]); quit(0)
