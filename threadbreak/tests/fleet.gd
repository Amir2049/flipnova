extends SceneTree
# godot --headless --path . -s tests/fleet.gd   : BURN HIS FLEET (sim/fleet.gd), rule by rule, and somebody goes through all of it
#   -- fly RUNS LATE SLOPPY EASE [trace]        : only whole runs                -- blind EASE : keys pressed without looking
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Pilot := preload("res://sim/pilot_fleet.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var s
func ok(c: bool, t: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + t)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(k := 0, ease := 1) -> void: w = World.new(); w.build_fleet(); w.ease = ease; s = w.sky; p = Player.new(); p.w = w; p.most = [6, 4, 3][ease]; w.again(k); p.spawn(w.checks[k]); p.check = k; p.safe = 0.0; seen = []; w.me = p
func empty() -> void: s.foes.clear(); s.shells.clear(); s.kites.clear(); s.rains.clear(); s.barrels.clear(); s.quiet = true      # an empty deck
func calm(i: int) -> void: s.quiet = false; s.ships[i].shut = true; for q in s.ships[i].guns: q.on = false      # his crew moves, his guns are gone
func step(i: Dictionary) -> Array: p.tick(i, T.DT); w.tick(T.DT); var ev = w.events; w.events = []; seen.append_array(ev); return ev
func run(t: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < t:
		var ev := step(press(o)); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hang(q: Vector2, v := Vector2.ZERO) -> void: p.p = q; p.prev = q; p.v = v; p.ground = false; p.ground_s = null
func hit(o := {}) -> Dictionary: var q := {"hit": true, "hit_p": true}; q.merge(o, true); return q

func fly(late: float, sloppy: int, ease: int, sd: int, trace := false, most := 260.0) -> Dictionary:
	fresh(0, ease); var b := Pilot.new(); b.w = w; b.pl = p; b.react = late; b.sloppy = sloppy; b.rng.seed = sd; s.rng.seed = sd; var t := 0.0; var hurts := {}; var at := []; var far := -99.0; var mark := 0.0; var slow := 0.0; var idle := 0.0; var act := 0.0; var blows := 0; var big := 0
	while t < most and not s.over:
		var ev := step(b.input(T.DT)); t += T.DT; act += T.DT
		for e in ev:
			if e.type == "hurt": hurts[e.why] = hurts.get(e.why, 0) + 1
			if e.type == "strike": blows += 1
			if e.type == "blast": big += 1
			if e.type in ["strike", "blast", "shot", "thru", "catch", "wave_hit", "break", "return"]: idle = maxf(idle, act); act = 0.0
			if trace and e.type in ["ship", "core", "thru", "sunk", "hurt", "die", "toss", "wave", "great", "return", "free", "run"]: print("   %6.1f s  x %6.1f y %5.1f  %s %s" % [t, p.p.x, p.p.y, e.type, e.get("why", e.get("name", e.get("n", "")))])
		for k in w.checks.size(): if s.reached(k, p) and k > p.check: p.check = k; at.append(snappedf(t, 0.1))
		if p.dead and p.dead_t > T.RETRY: w.again(p.check); p.spawn(w.checks[p.check]); b.hist.clear()
		if p.p.x > far + 5.0: far = p.p.x; slow = maxf(slow, t - mark); mark = t
	return {"t": t, "won": s.over, "tosses": s.tosses, "hurts": hurts, "deaths": p.deaths, "at": at, "stuck": slow, "x": p.p.x, "y": p.p.y, "idle": idle, "blows": blows, "blasts": big, "chain": s.best_chain, "gold": s.golds}
## somebody who does not look: does that get home?
func blind(k: String, ease: int) -> Dictionary:
	fresh(0, ease); var t := 0.0
	while t < 150.0 and not s.over:
		var o := press({"x": 1.0}); var q := fmod(t, 0.9)
		if k in ["mash", "mash_jump"]: o.hit_p = fmod(t, 0.15) < T.DT; o.hit = o.hit_p
		if k == "beat": o.hit_p = fmod(t, 0.42) < T.DT; o.hit = o.hit_p
		if k == "mash_jump": o.jump = q < 0.3; o.jump_p = q < T.DT
		if k == "all": o.hit_p = fmod(t, 0.2) < T.DT; o.hit = o.hit_p; o.thread = q > 0.3; o.thread_p = q > 0.3 and q < 0.3 + T.DT; o.jump_p = q < T.DT; o.jump = q < 0.3
		step(o); t += T.DT; for i in w.checks.size(): if s.reached(i, p) and i > p.check: p.check = i
		if p.dead and p.dead_t > T.RETRY: w.again(p.check); p.spawn(w.checks[p.check])
	return {"home": s.over, "t": snappedf(t, 0.1), "x": int(p.p.x), "place": p.check, "lost": p.deaths}
func _init() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() and a[0] == "fly":
		var sum := 0.0; var won := 0; var runs := int(a[1])
		for i in runs:
			var r := fly(float(a[2]), int(a[3]), int(a[4]), i + 1, a.size() > 5); sum += r.t; won += int(r.won)
			print("%s %5.1f s  x %5.0f y %3.0f  blows %d  blasts %d  chain %d  gold %d  thrown up %d  hurt %s  lost %d  longest in one place %.1f, without anything %.1f s  %s" % ["home" if r.won else "LOST", r.t, r.x, r.y, r.blows, r.blasts, r.chain, r.gold, r.tosses, r.hurts, r.deaths, r.stuck, r.idle, r.at])
		print("%d of %d home, %.1f s on average" % [won, runs, sum / runs]); quit(); return
	if a.size() and a[0] == "blind": for k in ["mash", "beat", "mash_jump", "all"]: print(k, " ", blind(k, int(a[1])))
	if a.size() and a[0] == "blind": quit(); return
	rules(); print("fleet: %d of %d passed" % [n - fails, n]); quit(int(fails > 0))

func rules() -> void:
	# --- the flash strike
	fresh(1); empty(); var d: Rect2 = s.ships[0].deck(); hang(Vector2(d.position.x + 20, d.end.y + 0.72)); run(0.1); ok(p.ground, "he stands on the first ship"); var f = s.foe("rag", p.p.x + 9.0, s.ships[0]); f.st = "still"
	var m: Dictionary = s.mark(p, Vector2.ZERO); ok(not m.is_empty() and m.what == f, "who is in front of him in reach is marked"); var x0: float = p.p.x; run(0.5, hit(), "strike"); ok(got("strike") == 1 and p.p.x > x0 + 6.0, "HIT: he is there (%.1f m in %.2f s)" % [p.p.x - x0, w.time])
	ok(f.st == "fly" and f.v.x > 15.0, "and the other one flies away"); run(T.DT * 2); ok(p.v.y > 6.0 and p.dash_ok, "he bounces up and has his dash")
	fresh(1); empty(); hang(Vector2(d.position.x + 20, d.end.y + 0.72)); run(0.1); f = s.foe("rag", p.p.x + 17.0, s.ships[0]); f.st = "still"; ok(s.mark(p, Vector2.ZERO).is_empty(), "17 m are too far"); f.p.x = p.p.x - 8.0; ok(s.mark(p, Vector2(1, 0)).is_empty(), "nobody is marked behind him when he points forward"); ok(s.mark(p, Vector2(-1, 0)).get("what") == f, "pointing at him he is")
	fresh(1); empty(); hang(Vector2(d.position.x + 12, d.end.y + 0.72)); run(0.1); var A = s.foe("rag", p.p.x + 8.0, s.ships[0]); var B = s.foe("rag", p.p.x + 12.0, s.ships[0]); A.st = "still"; B.st = "still"; run(0.3, hit(), "strike"); run(0.8, {}, "down"); ok(B.st != "still", "who flies takes the next one with him")
	# --- gold: pressed again as he comes off
	fresh(1); empty(); hang(Vector2(d.position.x + 8, d.end.y + 0.72)); run(0.1); for i in 4: s.foe("still", p.p.x + 7.0 + 8.0 * i, s.ships[0])
	run(0.4, hit(), "strike"); run(0.20); run(0.4, hit(), "strike"); ok(s.golds == 1 and s.chain == 2, "HIT again as he comes off is gold (chain %d)" % s.chain)
	fresh(1); empty(); hang(Vector2(d.position.x + 8, d.end.y + 0.72)); run(0.1); for i in 4: s.foe("still", p.p.x + 7.0 + 8.0 * i, s.ships[0])
	run(0.4, hit(), "strike"); run(0.02); run(0.4, hit(), "strike"); ok(s.golds == 0 and s.chain == 2, "too early is an ordinary one"); run(0.05); run(0.05, hit()); run(0.1); run(0.4, hit(), "strike"); ok(s.golds == 0, "who only hammers gets no gold")
	run(3.0); ok(s.chain == 0, "who stops loses the chain")
	# --- red
	fresh(1); empty(); hang(Vector2(d.position.x + 20, d.end.y + 0.72)); run(0.1); f = s.foe("thorn", p.p.x + 6.0, s.ships[0]); f.t = 0.0; f.out = true; f.hold = true; ok(s.mark(p, Vector2.ZERO).red, "thorns out: he is marked red"); var h: int = p.hearts; run(0.4, hit()); ok(p.hearts == h - 1 and p.v.x < 1.0 and f.st != "fly", "who hits red is hurt")
	fresh(1); empty(); hang(Vector2(d.position.x + 20, d.end.y + 0.72)); run(0.1); f = s.foe("thorn", p.p.x + 6.0, s.ships[0]); f.hold = true; h = p.hearts; run(0.3, hit(), "strike"); ok(p.hearts == h, "thorns in: he is only a rag"); empty(); f = s.foe("thorn", p.p.x + 9.0, s.ships[0]); f.hold = false; seen = []; run(3.2); ok(got("thorns") >= 1, "they come out and go in")
	# --- powder
	fresh(1); empty(); hang(Vector2(d.position.x + 10, d.end.y + 0.72)); run(0.1); f = s.foe("boom", p.p.x + 7.0, s.ships[0]); var c = s.foe("rag", p.p.x + 13.0, s.ships[0]); f.st = "still"; c.st = "still"; run(0.3, hit(), "strike"); seen = []; run(1.2, {}, "blast"); run(0.1); ok(got("blast") >= 1 and c.dead_(), "the powder boy flies and blows up among the others")
	fresh(1); empty(); hang(Vector2(d.position.x + 10, d.end.y + 0.72)); run(0.1); f = s.foe("boom", p.p.x + 8.0, s.ships[0]); calm(0); h = p.hearts; run(5.0, {}, "hurt"); ok(p.hearts == h - 1 and got("boom_tell") == 1, "left alone he runs up, warns, and blows up beside him")
	fresh(1); empty(); hang(Vector2(d.position.x + 10, d.end.y + 0.72)); run(0.1); var b = s.barrel(p.p.x + 8.0, s.ships[0]); var b2 = s.barrel(p.p.x + 10.6, s.ships[0]); run(0.4, hit(), "strike"); run(0.6); ok(not b.on and not b2.on and got("blast") >= 2, "one barrel lights the next")
	# --- guns and their balls
	fresh(1); empty(); var g = s.ships[0].guns[0]; hang(Vector2(g.p.x - 11.0, d.end.y + 0.72)); run(0.1); h = p.hearts; s.quiet = false; seen = []; run(6.0, {}, "shot"); ok(got("gun_tell") >= 1 and s.shells.size() == 1, "a gun warns and fires"); run(3.0, {}, "hurt"); ok(p.hearts == h - 1, "its ball hurts who stands there")
	fresh(1); empty(); g = s.ships[0].guns[0]; hang(Vector2(g.p.x - 14.0, d.end.y + 0.72)); run(0.1); s.quiet = false; run(6.0, {}, "shot"); s.quiet = true; h = p.hearts; var ball = s.shells[0]; run(0.25); run(0.5, hit(), "strike"); ok(ball.back and p.hearts == h, "HIT at the ball: it goes back"); run(1.5, {}, "gun_down"); ok(not g.on, "into the gun, and the gun is gone")
	fresh(1); empty(); g = s.ships[0].guns[0]; for i in 2: s.blow(g, 1.0, Vector2.RIGHT, "x")
	ok(g.on, "a gun stands two blows"); s.blow(g, 1.0, Vector2.RIGHT, "x"); ok(not g.on, "not three")
	# --- the heart of a ship
	fresh(1); empty(); ok(not s.ships[0].open and s.mark(p, Vector2.ZERO).is_empty(), "while its guns stand the heart is shut"); for q in s.ships[0].guns: s.blow(q, 9.0, Vector2.RIGHT, "x")
	run(0.1); ok(s.ships[0].open and got("core") == 1, "no gun left: the heart is open"); hang(s.ships[0].core + Vector2(-9, -1)); p.hearts = 2; run(0.1, hit()); run(1.0, {}, "thru"); ok(got("thru") == 1, "HIT: he goes through it"); run(2.0, {}, "sunk"); ok(s.ships[0].gone and p.hearts == 3, "the ship is gone and gives a heart"); run(0.2); ok(p.p.x > s.ships[0].x1 and p.v.x > 8.0, "and he flies on in front of it (x %.0f, %.0f m/s)" % [p.p.x, p.v.x]); ok(not s.ships[0].solids[0].on, "nobody can stand on it any more")
	# --- who strikes
	for e in 3:
		fresh(1, e); empty(); s.quiet = false; for q in s.ships[0].guns: q.on = false
		s.ships[0].open = false; s.ships[0].shut = true; hang(Vector2(d.position.x + 24, d.end.y + 0.72)); run(0.1); for i in 5: s.foe("rag", p.p.x + 4.0 + 2.0 * i, s.ships[0])
		var most := 0; for i in 900: p.hearts = 4; step(press()); most = maxi(most, s.foes.filter(func(q): return q.st in ["tell", "lunge"]).size())
		ok(most == [1, 2, 3][e], "%s: %d of them at once, never more" % [["CALM", "FAIR", "FIERCE"][e], most])
	fresh(1); empty(); hang(Vector2(d.position.x + 20, d.end.y + 0.72)); run(0.1); f = s.foe("rag", p.p.x + 1.8, s.ships[0]); s.quiet = false; for q in s.ships[0].guns: q.on = false
	s.ships[0].shut = true; run(3.0, {}, "foe_tell"); f = s.foes[0]; run(0.4, {"x": -1.0, "dash_p": true}); h = p.hearts; run(0.4); ok(p.hearts == h, "a rag warns, and who dashes away is not hurt")
	fresh(2); empty(); d = s.ships[1].deck(); hang(Vector2(d.position.x + 6, d.end.y + 0.72)); run(0.1); f = s.foe("tailor", p.p.x + 9.0, s.ships[1]); s.quiet = false; for q in s.ships[1].guns: q.on = false
	s.ships[1].shut = true; run(6.0, {}, "slam"); ok(got("slam") == 1 and s.waves.size() == 2, "the tailor strikes the deck: a wave to both sides"); h = p.hearts; while s.waves.size() and s.waves.all(func(q): return absf(q.x - p.p.x) > 2.6): step(press())
	run(0.05, {"jump": true, "jump_p": true}); run(0.5, {"jump": true}); ok(p.hearts == h, "who jumps is over it"); for i in 5: s.blow(f, 1.0, Vector2.RIGHT, "x")
	ok(f.st != "fly", "he stands five blows"); s.blow(f, 1.0, Vector2.RIGHT, "x"); ok(f.st == "fly", "the sixth throws him overboard")
	# --- in the air
	fresh(0); var t0: float = w.time; run(0.05, {"x": 1.0}); var k0: int = s.kites.size(); ok(k0 >= 5, "%d kites over the abyss" % k0)
	var bot := Pilot.new(); bot.w = w; bot.pl = p; bot.rng.seed = 2; var top := 0; var low := 99.0; while w.time < t0 + 12.0 and not (p.ground and p.p.x > s.ships[0].x0): step(bot.input(T.DT)); top = maxi(top, s.chain)
	ok(top >= 4 and p.p.x > s.ships[0].x0 - 2.0, "from kite to kite to the first ship without touching anything (chain %d, %.1f s)" % [top, w.time - t0])
	fresh(1); empty(); hang(Vector2(s.ships[0].x1 + 8.0, -14.0), Vector2(0, -20)); run(2.5, {}, "toss"); ok(got("toss") == 1 and p.v.y > 15.0 and not p.dead, "nobody dies of falling"); run(2.4); ok(p.p.y > 0.0, "he comes up again")
	# --- the ship that burns behind him
	fresh(3); empty(); var fire: float = s.storm.x; ok(s.storm.on and p.p.x - fire > 14.0, "the fire is behind him (%.0f m)" % (p.p.x - fire)); run(1.5); ok(s.storm.x > fire + 6.0, "and comes"); seen = []; h = p.hearts; run(9.0, {}, "hurt"); ok(p.hearts == h - 1 and p.v.x > 8.0, "it takes a heart and throws him on"); run(2.0, {"x": 1.0}); ok(s.sections.any(func(q): return not q.on), "what it has reached falls")
	# --- the great gun
	fresh(5); empty(); s.quiet = false; s.ships[s.LAST].wave = 9; for q in s.ships[s.LAST].guns: q.on = false
	hang(Vector2(s.great.p.x - 34.0, s.ships[s.LAST].y + 0.72)); run(9.0, {}, "great"); ok(got("great_tell") == 1 and s.great.ball != null, "no gun and nobody left: the great gun fires"); var gb = s.great.ball; h = p.hearts; while gb.p.x - p.p.x > 9.0 and gb.on: step(press())
	ok(s.mark(p, Vector2.ZERO).get("red", false), "a blow does nothing to that ball: red"); run(1.2, {"thread": true, "thread_p": true, "x": 1.0}, "return"); ok(got("return") == 1, "THREAD takes it round"); run(3.0, {}, "core"); ok(s.ships[s.LAST].open and p.hearts == h, "and into the great gun: the last heart is open")
	hang(s.ships[s.LAST].core + Vector2(-8, 0)); run(0.1, hit()); run(4.0, {}, "free"); ok(s.over and got("free") == 1, "through the last one: the fleet is gone")
	# --- starting again, and the same buttons
	fresh(2); ok(s.ships[0].gone and not s.ships[1].gone and p.p.x > s.ships[1].x0, "from the third place: the first ship is gone, the second is whole"); w.again(0); ok(not s.ships[0].gone and s.ships[0].solids[0].on, "from the start all are there")
	var a0 := fly(0.0, 0, 1, 3); var a1 := fly(0.0, 0, 1, 3); ok(a0 == a1, "the same buttons give the same fight"); ok(a0.won, "somebody without a mistake gets through: %.0f s, %d blows, %d blasts, chain %d, lost %d" % [a0.t, a0.blows, a0.blasts, a0.chain, a0.deaths]); ok(a0.idle < 4.0, "never longer than %.1f s without something happening" % a0.idle)
