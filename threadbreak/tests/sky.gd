extends SceneTree
# godot --headless --path . -s tests/sky.gd   : THE STOLEN SKY (sim/sky.gd), rule by rule, and somebody flies the whole way
#   -- fly RUNS LATE SLOPPY EASE [trace]      : only flights: how long, how often he fell, was hurt, died
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Pilot := preload("res://sim/pilot_sky.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var s
func ok(c: bool, t: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + t)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(k := 0, ease := 1) -> void: w = World.new(); w.build_sky(); w.ease = ease; s = w.sky; p = Player.new(); p.w = w; p.most = [6, 4, 3][ease]; w.again(k); p.spawn(w.checks[k]); p.check = k; p.safe = 0.0; seen = []
func step(i: Dictionary) -> Array: p.tick(i, T.DT); w.tick(T.DT); var ev = w.events; w.events = []; seen.append_array(ev); return ev
func run(t: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < t:
		var ev := step(press(o)); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hang(q: Vector2, v := Vector2.ZERO) -> void: p.p = q; p.prev = q; p.v = v; p.ground = false; p.ground_s = null
func fly(late: float, sloppy: int, ease: int, sd: int, trace := false, most := 170.0) -> Dictionary:
	fresh(0, ease); var b := Pilot.new(); b.w = w; b.pl = p; b.react = late; b.sloppy = sloppy; b.rng.seed = sd; s.rng.seed = sd; var t := 0.0; var hurts := {}; var at := []; var was := 0; var said := 0.0; var far := 0.0; var mark := 0.0; var slow := 0.0; var idle := 0.0; var act := 0.0
	while t < most and not s.over:
		var ev := step(b.input(T.DT)); t += T.DT; act += T.DT
		for e in ev:
			if e.type == "hurt": hurts[e.why] = hurts.get(e.why, 0) + 1
			if e.type in ["star", "catch", "crow_down", "swing", "bolt_tell", "crow_tell", "ride", "call", "dive", "comet", "knot_cut", "land", "jump", "toss", "cage"]: idle = maxf(idle, act); act = 0.0
			if trace and e.type in ["storm", "whale", "ride", "call", "dive", "leap", "thrown", "comet", "hurt", "die", "toss", "knot_cut", "free", "whole", "crows"]: print("   %6.1f s  x %6.1f y %5.1f  %s %s" % [t, p.p.x, p.p.y, e.type, e.get("why", e.get("name", e.get("what", "")))])
		if p.ground: for k in w.checks.size(): if p.p.x > w.checks[k].x and absf(p.p.y - w.checks[k].y) < 4.0 and k > p.check: p.check = k; at.append(snappedf(t, 0.1))
		if p.dead and p.dead_t > T.RETRY: w.again(p.check); p.spawn(w.checks[p.check]); b.hist.clear()
		if p.p.x > far + 6.0: far = p.p.x; slow = maxf(slow, t - mark); mark = t
	return {"t": t, "won": s.over, "lit": s.lit(), "of": s.stars.size(), "tosses": s.tosses, "hurts": hurts, "deaths": p.deaths, "at": at, "crows": s.gone, "stuck": slow, "x": p.p.x, "idle": idle}
## somebody who does not look: only keys held or pressed in a rhythm. Does that get home?
func blind(k: String, ease: int) -> Dictionary:
	fresh(0, ease); var t := 0.0
	while t < 100.0 and not s.over:
		var q := fmod(t, 0.9); var o := press({"x": 1.0}); if k in ["jump", "both"]: o.jump = q < 0.3; o.jump_p = q < T.DT
		if k in ["thread", "both"]: o.thread = q > 0.3; o.thread_p = q > 0.3 and q < 0.3 + T.DT
		if k == "both": o.hit_p = fmod(t, 0.3) < T.DT; o.hit = o.hit_p
		step(o); t += T.DT; if p.ground: for i in w.checks.size(): if p.p.x > w.checks[i].x and absf(p.p.y - w.checks[i].y) < 4.0 and i > p.check: p.check = i
		if p.dead and p.dead_t > T.RETRY: w.again(p.check); p.spawn(w.checks[p.check])
	return {"home": s.over, "t": snappedf(t, 0.1), "x": int(p.p.x), "lost": p.deaths, "lit": s.lit()}
func _init() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() and a[0] == "fly":
		var sum := 0.0; var won := 0; var runs := int(a[1]); for i in runs: var r := fly(float(a[2]), int(a[3]), int(a[4]), i + 1, a.size() > 5); sum += r.t; won += int(r.won); print("%s %5.1f s  x %5.0f  lit %d/%d  thrown up %d  hurt %s  lost %d  crows %d  longest in one place %.1f s, without anything %.1f s  %s" % ["home" if r.won else "LOST", r.t, r.x, r.lit, r.of, r.tosses, r.hurts, r.deaths, r.crows, r.stuck, r.idle, r.at])
		print("%d of %d home, %.1f s on average" % [won, runs, sum / runs]); quit(); return
	if a.size() and a[0] == "blind": for k in ["run", "jump", "thread", "both"]: print(k, " ", blind(k, int(a[1])))
	if a.size() and a[0] == "blind": quit(); return
	rules(); print("%d of %d passed" % [n - fails, n]); quit(int(fails > 0))
func rules() -> void:
	fresh(); ok(w.checks.size() == 8 and s.stars.size() == 28, "eight places to start from, %d stars" % s.stars.size()); ok(not s.storm.on, "at first nothing hunts him")
	hang(Vector2(11, 6), Vector2(8, 0)); run(0.2, {"x": 1.0, "thread": true, "thread_p": true}, "star"); ok(s.stars[0].lit and got("star") == 1, "a star he catches lights"); run(0.4, {"thread": true}); ok(got("star") == 1, "once")
	for i in 3: s._light(s.stars[i + 1], p)
	ok(got("whole") + w.events.filter(func(e): return e.type == "whole").size() == 1 and s.whole[0], "four of four: the constellation is whole"); p.hearts = 2; s.whole[1] = false; for q in s.stars: if q.g == 1 and not q.lit: s._light(q, p)
	ok(p.hearts == 3, "and gives a heart back"); w.again(1); ok(s.lit() > 6, "what is lit stays lit when he starts again")
	fresh(1); run(0.5); ok(s.storm.on and s.gap(p) > 25, "from the first island the storm is there, far enough"); var g0: float = s.gap(p); run(2.0); ok(s.gap(p) < g0 - 10, "who stands still is caught up with (%.0f to %.0f m)" % [g0, s.gap(p)]); seen = []; var h0: int = p.hearts; run(6.0, {}, "hurt"); ok(p.hearts == h0 - 1 and p.v.x > 10 and s.gap(p) > 8, "it takes a heart and throws him on")
	fresh(1); s.storm.x = p.p.x - 90; run(1.0); ok(s.storm.v > 12, "far ahead: it hurries"); s.storm.x = p.p.x - 6; run(0.8); ok(s.storm.v < 9.0, "near him it is slower than he runs (%.1f)" % s.storm.v)
	fresh(1); hang(Vector2(114, 6)); run(1.0, {}, "sheet"); var y0: float = p.p.y; run(0.4); ok(absf(p.p.y - y0) < 0.1 and p.ground, "a cloth holds for a moment"); run(0.7); ok(p.p.y < y0 - 1.0, "then it sinks with him"); run(5.0); ok(s.sheets[0].st == "still", "and comes back")
	fresh(1); hang(Vector2(124, 6.2)); s.storm.x = -200; var cage = s.stars[7]; ok(cage.cage and not cage.an.on, "a star in a cage is no ring"); run(0.3); p.face = 1.0; run(0.1, {"jump": true, "jump_p": true}); run(0.5, {"jump": true, "hit": true, "hit_p": true, "y": 1.0}, "cage"); ok(cage.an.on and got("cage") == 1, "a blow opens it")
	fresh(3); s.storm.x = -200; hang(Vector2(288, 8)); run(0.3, {"thread": true, "thread_p": true}, "comet"); ok(p.a == s.comets[0].an, "the comet is caught"); var top := 0.0; for i in 400: step(press({"thread": true, "x": 1.0})); top = maxf(top, p.p.y)
	ok(got("comet_end") == 1 and p.p.x > 330 and top > 17, "it carries him to x %.0f, %.0f m high" % [p.p.x, top])
	fresh(4); run(0.2); run(3.0, {}, "whale"); run(1.8); ok(s.whale.st == "wait", "the whale comes up and waits"); hang(Vector2(380, 9)); s.flocks = []; s.bolt_t = 99.0; run(1.0, {}, "ride"); ok(s.aboard(p), "he stands on its back"); var u: float = p.p.x - s.whale.x; run(2.0); ok(absf(p.p.x - s.whale.x - u) < 0.6 and s.whale.v > 9.0, "it swims and takes him along (%.1f m/s)" % s.whale.v)
	u = p.p.x - s.whale.x; run(0.05, {"jump": true, "jump_p": true}); run(0.3, {"jump": true}); ok(not p.ground, "he jumps"); run(1.2); ok(p.ground and absf(p.p.x - s.whale.x - u) < 1.2, "and comes down where he jumped off (%.2f m)" % (p.p.x - s.whale.x - u))
	u = p.p.x - s.whale.x; run(0.5, {"x": 1.0}); ok(absf(p.p.x - s.whale.x - u - 4.2) < 1.2, "on its back he runs as on a floor (%.1f m in half a second)" % (p.p.x - s.whale.x - u))
	hang(Vector2(s.whale.x - 3, -7.0), Vector2(0, -10)); seen = []; run(0.3, {}, "toss"); ok(got("toss") == 1, "beside it he falls: its tail throws him up"); p.numb = true; run(1.6); ok(s.aboard(p), "back onto its back"); p.numb = false; s.crows.clear()
	fresh(4); run(5.0, {}, "whale"); run(1.8); hang(Vector2(390, 9)); s.flocks = []; s.bolt_t = 999.0; run(1.0, {}, "ride"); s.whale.x = 640.0; s.whale.dived = true; s.storm.x = 500; hang(Vector2(664, 9)); run(0.6); var hk = s.hooks[0]; var hp: int = p.hearts; run(4.0, {}, "hurt"); ok(p.hearts == hp - 1 and absf(p.p.x - hk.x) < 1.5, "a low gaff takes a heart from who stands there"); run(1.2); while s.hooks[1].x - p.p.x > 4.2: run(T.DT)
	run(0.3, {"jump": true, "jump_p": true}); run(1.0, {}, "hook_clear"); ok(got("hook_clear") == 1 and p.hearts == hp - 1, "who jumps is over it")
	run(1.5, {}, "hook_clear"); ok(got("hook_clear") == 2 and p.hearts == hp - 1, "and under the high one who stays down")
	fresh(1); s.storm.x = -200; s.flocks = []; hang(Vector2(92, -7), Vector2(0, -20)); run(0.3, {}, "toss"); ok(p.v.y > 25 and not p.dead, "over the sea nobody dies of falling"); run(0.7, {"thread": true, "thread_p": true, "x": 1.0}, "catch"); ok(p.a != null, "and on the way up he can take a star"); var hq: int = p.hearts; s.dry = 0; for i in 5: hang(Vector2(92, -7.9), Vector2(0, -20)); s.storm.x = -200; run(0.4)
	ok(p.hearts == hq - 1, "who never takes hold pays a heart (%d of %d)" % [p.hearts, hq])
	fresh(1); s.flocks = []; s.storm.x = -300; s.call_crows(1, p); var c = s.crows[0]; var h: int = p.hearts; run(4.0, {}, "hurt"); ok(got("crow_tell") == 1 and got("crow_dive") == 1 and p.hearts == h - 1, "a crow warns, dives, and takes a heart from who stands there")
	fresh(1); s.flocks = []; s.storm.x = -300; s.call_crows(1, p); c = s.crows[0]; run(3.0, {}, "crow_tell"); c.p = p.p + Vector2(1.7, 0.6); c.st = "wing"; c.t = 0.0; p.face = 1.0; run(0.4, {"hit": true, "hit_p": true, "x": 1.0}, "crow_down"); ok(got("crow_down") == 1 and s.crows.is_empty(), "one blow ends it")
	fresh(1); s.flocks = []; s.storm.x = -300; s.call_crows(1, p); c = s.crows[0]; run(3.0, {}, "crow_tell"); hang(c.p + Vector2(-5, -3)); s._crows(T.DT, p); run(0.05); var q0: float = p.p.x; run(0.8, {"thread": true, "thread_p": true, "x": 1.0}, "crow_down"); ok(got("crow_down") == 1 and p.v.x > 12, "THREAD on it: he flies past and it is a rag (%.0f m/s)" % p.v.x); ok(w.anchors.all(func(k): return k.kind != "crow"), "and no ring is left of it")
	fresh(1); s.flocks = []; s.storm.x = -300; for i in 3: s.call_crows(2, p)
	var most := 0; for i in 1200: p.hearts = 4; step(press()); most = maxi(most, s.crows.filter(func(k): return k.st in ["tell", "dive"]).size())
	ok(most == 1, "never two of them at once (%d)" % most)
	for e in 3: fresh(4, e); run(5.0, {}, "whale"); run(1.8); hang(Vector2(390, 9)); s.flocks = []; run(1.0, {}, "ride"); run(4.0, {}, "bolt_tell"); var b = s.bolts[0]; var t0: float = w.time; p.p.x = b.x + 3.4 * (1.0 if s.bolts.size() < 2 or s.bolts[1].x < b.x else -1.0); h = p.hearts; run(2.0, {}, "bolt_hit"); run(0.3); ok(p.hearts == h and w.time - t0 > 1.0, "lightning, ease %d: %.2f s of warning, and beside it one is safe" % [e, w.time - t0 - 0.3])
	fresh(7); run(0.4); ok(s.storm.end < INF, "at the heart the storm stands on both sides"); s.crows.clear(); for k in 3: var kn = s.knots[k]; s.bolts.clear(); s.struck(kn, {"dmg": 12.0, "id": "air"}, Vector2.RIGHT, kn.r.get_center(), "knot"); ok(not kn.cut, "a cord holds the first blow"); s.struck(kn, {"dmg": 12.0, "id": "air"}, Vector2.RIGHT, kn.r.get_center(), "knot"); ok(kn.cut, "not the second")
	step(press()); ok(s.over and got("free") == 1 and s.crows.is_empty(), "three cords: the sky is free"); run(3.0); ok(s.storm.x < 900, "and the storm is gone")
	fresh(7); run(0.4); s._cut(s.knots[0], p); w.again(7); ok(s.cuts() == 0, "who is lost there begins with three cords again")
	var a0 := fly(0.0, 0, 1, 3); var a1 := fly(0.0, 0, 1, 3); ok(a0 == a1, "the same buttons give the same flight"); ok(a0.won, "somebody without a mistake gets home: %.0f s, thrown up %d, lost %d" % [a0.t, a0.tosses, a0.deaths]); ok(a0.stuck < 8.0, "nowhere longer than %.1f s in one place" % a0.stuck)
