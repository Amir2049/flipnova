extends SceneTree
# godot --headless --path . -s tests/run.gd [-- --fights 20]   : the rules, without a picture
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Hands := preload("res://sim/hands.gd"); const Race := preload("res://sim/race.gd"); const Track := preload("res://sim/track.gd"); const Runner := preload("res://sim/runner.gd")
var fails := 0; var n := 0
func ok(c: bool, s: String) -> void:
	n += 1; if not c: fails += 1
	print(("ok   " if c else "FAIL ") + s)
func make(flat := false) -> Array:
	var w := World.new()
	if flat: w.box(-200, 200, -4, 0)
	else: w.build()
	var p := Player.new(); p.w = w; p.spawn(Vector2(0, 0) if flat else w.checks[0]); return [w, p]
func press(o := {}) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}; i.merge(o, true); return i
func _init() -> void:
	var args := OS.get_cmdline_user_args(); var part: String = args[0] if args.size() > 0 else "all"
	if part in ["all", "feel"]: feel()
	if part in ["all", "way"]: way()
	if part in ["all", "fast"]: fights(0.12, int(args[1]) if args.size() > 1 else 6)
	if part in ["all", "slow"]: fights(0.25, int(args[1]) if args.size() > 1 else 6)
	if part == "tracks": tracks(int(args[1]), int(args[2]))
	if part == "pieces": pieces(int(args[1]), int(args[2]))
	if part == "races": races(int(args[1]), int(args[2]))
	if part == "lazy": masher(args[1], int(args[2]))
	if part == "clumsy": clumsy(float(args[1]), int(args[2]))
	print("%s: %d of %d passed" % [part, n - fails, n]); quit(1 if fails else 0)
func clumsy(late: float, runs: int) -> void:
	var falls := {}; var done := 0; var total := 0.0; var times := []; var won := 0; var tries := 0; var ft := 0.0; var why := {}
	for r in runs:
		var g := make(); var w = g[0]; var p = g[1]; var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.react = 0.2; var h := Hands.new(); h.late = late; h.rng.seed = r + 1; var t := 0.0; var f := 0; var last_x := 0.0; var b := Boss.new(); b.setup(w, p, r + 1); pi.b = b
		while t < 100 and p.p.x < 176:
			p.tick(h.pass_on(pi.input(T.DT), T.DT), T.DT); w.tick(T.DT); t += T.DT
			for k in w.checks.size(): if p.p.x > w.checks[k].x and p.ground: p.check = maxi(p.check, k)
			if p.ground: last_x = p.p.x
			if p.dead: f += 1; var z := "%d" % int(last_x); falls[z] = falls.get(z, 0) + 1; t += T.RETRY; p.spawn(w.checks[p.check])
		if p.p.x >= 176: done += 1; times.append(int(t))
		else: times.append("stuck at %.0f,%.0f thread %s" % [p.p.x, p.p.y, str(p.a != null)])
		for k in 6:      # six tries at the beast
			b.reset(); b.rng.seed = r * 10 + k; p.spawn(Vector2(177, 4)); w.events.clear(); var q := 0.0; tries += 1
			while q < 150 and not p.dead and b.hp > 0: p.tick(h.pass_on(pi.input(T.DT), T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); q += T.DT
			for e in w.events: if e.type == "hurt" or e.type == "die" and e.get("why", "") == "fall": why[e.why] = why.get(e.why, 0) + 1
			if b.hp <= 0: won += 1; ft += q; break
	print("     hands up to %.2f s late, one press in 12 forgotten: way done %d of %d in %s s, falls, by the last place he stood %s | beast: %d won, %d tries, %.0f s a win, hurt by %s" % [late, done, runs, str(times), str(falls), won, tries, ft / maxf(1, won), str(why)])
## who can beat the beast without playing the game? masher = runs at it, jumps, hits, never looks. walker = the pilot without a thread. camper = stands in the corner and hits.
func masher(kind: String, count: int) -> void:
	var won := 0; var len := 0.0; var died := 0.0; var left := 0; var by := {}; var held := 0.0; var all := 0.0
	for k in count:
		var g := make(); var w = g[0]; var p = g[1]; var b := Boss.new(); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = 0.25; p.spawn(Vector2(177, 4)); var t := 0.0; var rng := RandomNumberGenerator.new(); rng.seed = k + 1; var hits := 0.0; var jump := 0.0
		while t < 180 and not p.dead and b.hp > 0:
			var i := press()
			if kind == "pilot": i = pi.input(T.DT)
			elif kind == "walker": i = pi.input(T.DT); i.thread = false; i.thread_p = false
			else:
				hits -= T.DT; jump -= T.DT; i.x = signf(b.x - p.p.x) if kind == "masher" else -1.0
				if hits <= 0: hits = 0.12 + rng.randf() * 0.12; i.hit_p = true
				if jump <= 0 and kind == "masher": jump = 0.35 + rng.randf() * 0.4; i.jump_p = true
				i.jump = jump > 0.15
			p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; all += T.DT; if p.a: held += T.DT
		if b.hp <= 0: won += 1; len += t; left += p.hearts
		else: died += t
		for z in b.hitby: by[z] = by.get(z, 0) + int(b.hitby[z])
	print("     %s: won %d of %d, %.0f s a win, %.1f hearts left, lost after %.0f s, on the thread %.0f %% of the fight, hurt it with %s" % [kind, won, count, len / maxf(1, won), left / maxf(1, won), died / maxf(1, count - won), 100 * held / all, str(by)])
## one runner alone on one way: [seconds or -1, falls, where he fell]
func alone(track: int, late: float, miss: float, quick: float, seed_ := 1, cap := 100.0) -> Array:
	var r := Race.new(); r.setup(track, ""); var l = r.lanes[0]; l.brain = Runner.new(); l.brain.setup(l.w, l.pl, seed_, late, miss, quick); r.lanes[1].far = true; r.lanes[1].time = 0.0; r.t = 0.0; var at := []
	while l.time < 0 and r.t < cap: var f: int = l.falls; var px: float = l.pl.p.x; r.tick(l.brain.input(T.DT), T.DT); if l.falls > f: at.append(int(px)); if at.size() > 14: break
	return [l.time, l.falls, at, int(l.pl.p.x), int(l.w.finish)]
## the rival's three levels against unsteady hands: who wins, how close, who used whom as an anchor
func races(from: int, to: int) -> void:
	for lv in ["easy", "normal", "hard"]:
		var won := 0; var gap := []; var used := 0; var t0 := []; var t1 := []; var lead := 0
		for k in range(from, to):
			var r := Race.new(); r.setup(k, lv); var l = r.lanes[0]; var b := Runner.new(); b.setup(l.w, l.pl, k + 100, 0.2, 0.08, 0.3); var first := -1
			while not r.over and r.t < 110:
				r.tick(b.input(T.DT) if r.t >= 0 else r.idle(), T.DT)
				if r.winner < 0 and r.t > 2: var f := 0 if l.pl.p.x > r.lanes[1].pl.p.x + 1 else 1 if l.pl.p.x < r.lanes[1].pl.p.x - 1 else first; if f != first: lead += 1; first = f
				for q in 2: for e in r.lanes[q].w.events: if e.type == "past": used += 1
				for q in 2: r.lanes[q].w.events.clear()
			if r.winner == 0: won += 1
			if l.time > 0 and r.lanes[1].time > 0: gap.append(absf(l.time - r.lanes[1].time))
			if l.time > 0: t0.append(l.time)
			if r.lanes[1].time > 0: t1.append(r.lanes[1].time)
		var m := func(a: Array) -> float: return a.reduce(func(x, y): return x + y, 0.0) / maxf(1, a.size())
		print("     %s: unsteady hands won %d of %d, his %.1f s, rival %.1f s, %.1f lead changes and %.1f grabs a race" % [lv, won, to - from, m.call(t0), m.call(t1), float(lead) / (to - from), float(used) / (to - from)])
## which piece throws people off
func pieces(from: int, to: int) -> void:
	var clean := {}; var hard := {}; var met := {}; var ex := {}
	for k in range(from, to):
		var w := World.new(); Track.make(w, k)
		for m in 2:
			var c := alone(k, 0.22 * m, 0.08 * m, 0.6 - 0.4 * m, 1, 60.0)
			for q in w.pieces: if m == 0: met[q[1]] = met.get(q[1], 0) + 1
			for z in c[2]:
				var name := "start"; for q in w.pieces: if q[0] - 3 < z: name = q[1]
				var h := clean if m == 0 else hard; h[name] = h.get(name, 0) + 1; if m == 0: ex[name] = "%d@%d" % [k, z]
	print("     met %s\n     falls clean %s %s\n     falls unsteady %s" % [str(met), str(clean), str(ex), str(hard)])
func tracks(from: int, to: int) -> void:
	var good := []; var why := {}; var sum := 0.0
	for k in range(from, to):
		var c := alone(k, 0.0, 0.0, 0.6); if c[0] < 0 or c[1] > 0: why["clean"] = why.get("clean", 0) + 1; if to - from < 13: print("     %d clean %s" % [k, str(c)])
		if c[0] < 0 or c[1] > 0: continue
		var worst := 0.0; var falls := 0; for s in [1, 2]: var u := alone(k, 0.22, 0.08, 0.2, s, 75.0); worst = maxf(worst, u[0] if u[0] > 0 else 999.0); falls += u[1]
		if to - from < 13: print("     %d clean %.1f, unsteady at worst %.1f, falls %d" % [k, c[0], worst, falls])
		if worst > 70 or falls > 6: why["unsteady"] = why.get("unsteady", 0) + 1; continue
		good.append([k, int(c[0] * 100), falls]); sum += c[0]
	print("GOOD ", JSON.stringify(good)); print("     ways %d-%d: %d good, %.1f s for the clean runner; refused %s" % [from, to, good.size(), sum / maxf(1, good.size()), str(why)])
func feel() -> void:
	var g := make(true); var w = g[0]; var p = g[1]; var t := 0.0
	while p.v.x < T.RUN - 0.05 and t < 1: p.tick(press({"x": 1.0}), T.DT); t += T.DT
	ok(t < 0.13, "full speed in %.3f s" % t)
	p.tick(press({"jump": true, "jump_p": true}), T.DT); t = 0; var y0: float = p.p.y
	while p.v.y > 0: p.tick(press({"jump": true}), T.DT); t += T.DT
	ok(absf(t - 0.345) < 0.02, "top of the jump after %.3f s, %.2f m high" % [t, p.p.y - y0])
	g = make(true); w = g[0]; p = g[1]; var a = w.anchor(4, 9); p.tick(press({"jump": true, "jump_p": true}), T.DT); for k in 20: p.tick(press({"jump": true}), T.DT)
	p.tick(press({"thread": true, "thread_p": true, "x": 1.0}), T.DT); ok(p.a == a, "the thread catches"); var worst := 0.0; var low := 9.0; var top := 0.0
	for k in 1200: p.tick(press({"thread": true}), T.DT); worst = maxf(worst, p.p.distance_to(a.p) - p.length); low = minf(low, p.p.y - T.HY); if k > 600: top = maxf(top, p.speed())
	ok(worst < 0.02, "never longer than itself (%.4f m)" % worst); ok(low > 0.3, "does not scrape the floor (%.2f m)" % low); ok(top < 16, "10 s of hanging make no speed out of nothing (%.1f m/s)" % top)
	for k in 1200: p.tick(press({"thread": true, "x": signf(p.v.x)}), T.DT); top = maxf(top, p.speed())
	ok(top <= T.CAP + 0.5, "pumping has a ceiling (%.1f m/s)" % top)
	var sp: float = p.speed(); p.tick(press(), T.DT); ok(p.a == null and p.speed() >= sp * 0.98, "letting go keeps the speed")
	g = make(true); w = g[0]; p = g[1]; w.box(3, 4, 5, 9); w.anchor(7, 9); p.tick(press(), T.DT); ok(p.aim == null, "no thread through a wall")
	g = make(true); w = g[0]; p = g[1]; w.box(6, 6.5, 0, 12); for k in 200: p.tick(press({"x": 1.0, "dash_p": k % 60 == 0}), T.DT)
	ok(p.p.x < 6.0 - T.HX + 0.01, "a dash does not go through a wall")
	g = make(true); w = g[0]; p = g[1]; w.solids.clear(); w.box(169, 221, -8, 4); p.spawn(Vector2(180, 4)); var jump_x := 0.0; for k in 400: var bx: float = p.p.x; p.tick(press({"x": 1.0, "jump": true, "jump_p": k % 100 == 0}), T.DT); jump_x = maxf(jump_x, absf(p.p.x - bx))
	ok(jump_x < 0.2, "far from the start he does not leap about (%.3f m a step)" % jump_x)
	var g1 := make(); var g2 := make(); var q1 := Pilot.new(); var q2 := Pilot.new(); q1.w = g1[0]; q1.pl = g1[1]; q2.w = g2[0]; q2.pl = g2[1]; for k in 2400: g1[1].tick(q1.input(T.DT), T.DT); g1[0].tick(T.DT); g2[1].tick(q2.input(T.DT), T.DT); g2[0].tick(T.DT)
	ok(g1[1].p == g2[1].p, "the same buttons, the same flight")
func way() -> void:
	var g := make(); var w = g[0]; var p = g[1]; var pi := Pilot.new(); pi.w = w; pi.pl = p; var t := 0.0; var log := []; var fast := 0.0
	while t < 90 and p.p.x < 176:
		p.tick(pi.input(T.DT), T.DT); w.tick(T.DT); t += T.DT; fast = maxf(fast, p.speed())
		for k in w.checks.size(): if p.p.x > w.checks[k].x and p.ground: p.check = maxi(p.check, k)
		if p.dead: log.append("%.0f,%.0f" % [p.p.x, p.p.y]); p.spawn(w.checks[p.check]); if log.size() > 12: break
	var steps := []; for s in w.solids: if s.kind == "solid" and s.r.position.x > -10 and s.r.position.x < 120 and s.r.end.y < 12: var from: float = w.floor_under(s.r.position.x - 0.6, s.r.end.y - 0.2); if from > -90 and s.r.end.y - from > 2.3 and s.r.end.y - from < 12: steps.append("%.0f: %.1f m" % [s.r.position.x, s.r.end.y - from])
	ok(steps.is_empty(), "no step on the way is higher than a jump %s" % str(steps))
	ok(p.p.x >= 176, "the way in can be done: %.1f s, fell %d times %s, top speed %.1f; stands at %.0f,%.0f" % [t, log.size(), str(log), fast, p.p.x, p.p.y])
func fights(react: float, count: int) -> void:
	var won := 0; var len := 0.0; var left := 0; var why := {}; var by := {}; var worst := ""
	for k in count:
		var g := make(); var w = g[0]; var p = g[1]; var b := Boss.new(); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = react; p.spawn(Vector2(177, 4)); var t := 0.0
		while t < 150 and not p.dead and b.hp > 0: p.tick(pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT
		if b.hp <= 0: won += 1; len += t; left += p.hearts
		for e in w.events: if e.type == "hurt": why[e.why] = why.get(e.why, 0) + 1
		for z in b.hitby: by[z] = by.get(z, 0) + int(b.hitby[z])
		worst += " %d@%d" % [int(b.hp), int(t)]
	print("     pilot who sees %.2f s late: won %d of %d, mean %.0f s, hearts left %.1f, hurt by %s, hurt it with %s | beast left@seconds %s" % [react, won, count, len / maxf(1, won), left / maxf(1, won), str(why), str(by), worst])
	if react < 0.2: ok(won > 0, "the beast can be beaten")
