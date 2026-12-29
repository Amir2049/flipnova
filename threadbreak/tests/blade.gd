extends "res://tests/duel.gd"
# godot --headless --path . -s tests/blade.gd   : how SEVER fights with his body (sim/blade.gd). A boss asks questions; each has answers; pressing one button is none of them
var A
func face_to_face(k := 0, ease_ := 1, gap := 2.4) -> void: fresh(k, ease_, true); A = s.arm; p.p = Vector2(16.0 if k == 0 else 224.0, T.HY + (0.0 if k == 0 else s.floors[1][2].r.end.y)); p.prev = p.p; p.v = Vector2.ZERO; p.ground = true; p.face = 1.0; h.p = p.p + Vector2(gap, 0.0); h.st = "drift"; h.t = 0.0; h.face = -1.0; run(0.05); seen = []
## he does k; what does the player do, and when (s before a stroke lands, counted for each of them)?
func ask(k: String, how: String, ease_ := 1) -> Dictionary:
	var o: Dictionary = load("res://sim/blade.gd").ATT[k]; face_to_face(0, ease_, 2.6 if k in ["snip", "great", "riposte"] else 8.0 if k in ["lunge", "drop"] else 11.0); if k == "rise": h.p = Vector2(16.4, T.HY); p.p = Vector2(16.0, 4.2); p.ground = false
	var hp0: int = p.hearts; A.go(k, p); var t := 0.0; var early_ := 0; var press_ := {}; var was := 9.0; var jumped := 0.0
	while t < 5.5 and (h.st == "swing" or A.shards.size() > 0):
		var n_: float = A.next(p); var i := {}; jumped = maxf(0.0, jumped - T.DT); if jumped > 0.0: i["jump"] = true
		if k == "rise" and how != "jump" and h.t < A.first() - 0.25: p.p.y = 4.2; p.v.y = 0.0
		match how:
			"parry": if n_ < 0.09 and was >= 0.09: i = hit()
			"dash": if n_ < 0.06 and was >= 0.06: i = {"dash_p": true, "x": (signf(h.p.x - p.p.x) if k != "rise" else 1.0)}
			"jump": if (A.wave_in(p) if k == "drop" else n_) < 0.20 and p.ground: jumped = 0.45; i = {"jump": true, "jump_p": true}
			"away": i["x"] = -1.0
		if how == "jump" and k == "drop" and h.t < A.first(): i["x"] = -1.0
		was = n_; var live: bool = A.live(); var ev := step(press(i)); t += T.DT
		if ev.any(func(e): return e.type == "hurt") and not live and not A.live() and A.shards.is_empty(): early_ += 1
	return {"lost": hp0 - p.hearts, "early": early_, "t": t}

func _initialize() -> void:
	var B = load("res://sim/blade.gd"); if B == null: print("FAIL sim/blade.gd is not there"); quit(1); return
	if OS.get_cmdline_user_args().size(): _one_button(int(OS.get_cmdline_user_args()[0])); return
	# --- HIT is a blow, not a journey
	fresh(); A = s.arm; stand(2.0); him(14.0, T.HY, "open"); run(0.6, hit()); ok(got("blow") == 0 and got("flash") == 0 and p.p.x < 4.0, "12 m away HIT cuts air: nobody is carried to him (x %.1f)" % p.p.x)
	face_to_face(); h.st = "open"; h.left = 9.0; var tiers := []; var stops := []; for i in 4: run(0.55, hit(), "blow")
	for e in seen: if e.type == "blow": tiers.append(e.tier); stops.append(e.stop)
	ok(tiers.size() == 4 and tiers[0] == 0 and tiers[2] > tiers[0] and tiers[3] > tiers[2], "four blows, each kind heavier: %s" % [tiers]); ok(stops.size() == 4 and stops[3] > stops[0] * 1.5, "and the picture stands longer: %s" % [stops])
	run(0.7); ok(h.st != "open" or h.left < 0.4, "the last one of the string sends him off: no string without an end (%s)" % h.st)
	face_to_face(); h.st = "open"; h.left = 1.0; run(0.4, hit(), "blow"); var l0: float = h.left; ok(l0 < 1.0, "a blow does not hold him open any longer: %.2f s left" % l0)
	# --- his guard
	face_to_face(); var hp: float = h.hp; run(0.4, hit(), "guarded"); ok(got("guarded") == 1 and h.hp == hp, "he walks with his guard up: no harm"); s.quiet = false; for i in 4:
		if h.st == "swing": break
		h.st = "drift"; h.t = 0.0; h.until = 9.0; h.p = p.p + Vector2(2.2 * p.face, 0); run(0.5, hit(), "guarded")
	ok(h.st == "swing" and h.k == "riposte", "hammer on it and he answers: %s %s" % [h.st, h.k])
	face_to_face(); h.face = 1.0; A.turn_t = 9.0; h.p = p.p + Vector2(2.2, 0); run(0.4, hit(), "blow"); ok(got("blow") == 1 and h.hp < hp, "from behind it lands")
	# --- his strokes: told, live for a moment, answered
	for k in B.ATT:
		var o: Dictionary = B.ATT[k]; var r := ask(k, "stand"); ok(r.lost >= 1 and r.early == 0, "%s: whoever stands there is hurt (%d), and only in its live moment" % [k, r.lost])
		for how in o.ans: r = ask(k, how); ok(r.lost == 0, "%s: %s is an answer (%d lost)" % [k, how, r.lost])
		if o.ans.size() < 2: ok(false, "%s has only one answer" % k)
		face_to_face(0, 1, 5.0); A.go(k, p); ok(A.first() >= 0.42 and h.st == "swing", "%s: %.2f s to see it" % [k, A.first()])
	for k in ["snip", "lunge"]: var a_ := []; for e in 3: face_to_face(0, e); A.go(k, p); a_.append(A.first()); if e == 2: ok(a_[0] > a_[1] and a_[1] > a_[2], "%s: slower on CALM, faster on FIERCE %s" % [k, a_])
	# --- meeting them
	face_to_face(0, 1, 2.6); A.go("snip", p); var was := 9.0; for z in 400:
		if h.st != "swing": break
		var n_: float = A.next(p); step(press(hit() if n_ < 0.09 and was >= 0.09 else {})); was = n_
	ok(got("met") == 3 and s.pos >= 40.0, "three strokes met: his balance is nearly half gone (%.0f)" % s.pos); ok(h.st == "open" and h.left > 1.0, "and he is wide open after it (%.2f s)" % h.left)
	face_to_face(0, 1, 2.6); var hh: int = p.hearts; A.go("snip", p); for z in 60: if h.st == "swing": run(0.15, hit())
	ok(p.hearts < hh, "hammering does not meet them")
	face_to_face(); A.go("snip", p); run(0.45, hit(), "blow"); ok(got("blow") == 1 and h.st == "swing", "a light blow does not stop him in his wind-up")
	face_to_face(); A.go("great", p); s.struck(h, {"id": "heavy", "dmg": 24.0, "stg": 18.0, "heavy": true, "power": 1.0, "stop": 0.08}, Vector2(1, 0), h.p, "body"); ok(got("stopped") + s.w.events.filter(func(e): return e.type == "stopped").size() == 1 and h.st == "open", "a heavy one does")
	# --- the balance
	face_to_face(0, 1, 9.0); s.pos = 99.0; h.st = "open"; h.left = 2.0; s.weigh(5.0); run(0.02); ok(h.st == "broken" and got("broken") == 1, "full: he goes down on one knee"); hp = h.hp; run(0.1); run(0.8, hit(), "rain_go"); ok(got("rain_go") == 1, "HIT: you fly to him, the execution"); while s.ring() > 0.05 and s.rain_t >= 0.0: step(press())
	run(0.1, hit()); ok(hp - h.hp > 0.2 * h.HP and hp - h.hp < 0.4 * h.HP, "it takes %.0f %% of his strength here" % ((hp - h.hp) / h.HP * 100.0)); ok(s.pos < 5.0, "and his balance begins anew")
	face_to_face(0, 1, 9.0); s.weigh(100.0); run(3.4); ok(h.st != "broken" and s.pos > 30.0 and s.pos < 80.0, "left alone he gets up again, still shaken (%.0f)" % s.pos)
	face_to_face(); s.pos = 50.0; run(8.0); ok(s.pos < 45.0, "his balance comes back when nobody troubles him (%.0f)" % s.pos)
	face_to_face(); h.hp = 1.0; h.st = "open"; h.left = 9.0; run(0.5, hit(), "blow"); run(0.1); ok(h.st == "broken" and got("turn") == 0, "his strength is gone: first the knee"); run(0.6, hit(), "rain_go"); run(2.4); ok(got("rain_go") == 1 and got("turn") == 1, "then the execution, then the next place")
	# --- through his line
	face_to_face(0, 1, 9.0); s.cut(p.p + Vector2(1.0, 0), Vector2(0, 1), 0.5); run(0.44); run(0.3, {"x": 1.0, "dash_p": true}); ok(got("threaded") == 1, "through the line"); run(0.6, hit(), "blow"); ok(got("flash") == 1 and got("blow") == 1, "now HIT flies to him, once"); h.p = p.p + Vector2(10, 0); h.st = "open"; h.left = 5.0; seen = []; run(0.5, hit()); ok(got("flash") == 0, "only once")
	# --- half of the shears
	face_to_face(0, 1, 11.0); A.go("throw", p); was = 9.0; for z in 500:
		if got("sent_back"): break
		var n_: float = A.next(p); step(press(hit() if n_ < 0.09 and was >= 0.09 else {})); was = n_
	ok(got("sent_back") == 1 and s.pos >= 12.0, "HIT sends his blade back into him (%.0f)" % s.pos)
	# --- he chooses
	fresh(0, 1, false); A = s.arm; var last := []; var triple := 0; var near_ := {}; var far__ := {}; var up_ := {}; s.rng.seed = 4; A.known = {"snip": 9, "lunge": 9}; h.n = 9
	for i in 900:
		A.time += 3.0; h.hp = h.HP * [0.9, 0.5, 0.2][i % 3]; var c := i / 300; p.p = h.p + [Vector2(2.5, 0), Vector2(16, 0), Vector2(1.5, 4.5)][c]; p.ground = c < 2; var k: String = A.choose(p); [near_, far__, up_][c][k] = [near_, far__, up_][c].get(k, 0) + 1; last.append(k); if last.size() > 2 and last[-1] == last[-2] and last[-2] == last[-3]: triple += 1
	ok(triple == 0, "never the same thing three times"); print("     near %s\n     far %s\n     above %s" % [near_, far__, up_])
	ok(near_.get("snip", 0) > 50 and far__.get("snip", 0) == 0, "near he snips, far he does not"); ok(up_.get("rise", 0) > 80 and near_.get("rise", 0) == 0, "above him: he rises"); ok(near_.size() >= 4 and far__.size() >= 4, "more than one thing everywhere: %d near, %d far" % [near_.size(), far__.size()])
	h.hp = h.HP; var first_ := {}; for i in 200: A.time += 3.0; p.p = h.p + Vector2(2.5, 0); first_[A.choose(p)] = true
	ok(not first_.has("great"), "the great cut comes later: %s" % [first_.keys()])
	# --- he stands, he comes, he stays in the picture
	for k in 2:
		fresh(k, 1, false); s.rng.seed = 3; p.safe = 999.0; var off_ := 0; var far_ := 0.0; var n_ := 0; var air := 0; var dir := 1.0; for z in int(30.0 / T.DT):
			p.safe = 9.0; if z % 400 == 0: dir = -dir
			step(press({"x": dir * 0.6})); if not s.act.is_empty(): break
			n_ += 1; far_ += absf(h.p.x - p.p.x); off_ += int(h.p.x < s.place().x0 - 0.1 or h.p.x > s.place().x1 + 0.1 or h.p.y < -9.0 or h.p.y > 17.0); if h.st == "drift" and not A.feet: air += 1
		ok(off_ == 0 and far_ / n_ < 8.5, "%s: he comes to you, %.1f m away on average, never out of the place" % [s.place().name, far_ / n_]); ok(air < n_ * 0.1, "and he stands on his feet (%.0f %% of his walking in the air)" % (100.0 * air / n_))
	print("%d checks, %d failed" % [n, fails]); quit(fails)

## -- EASE : one button is no answer
func _one_button(e: int) -> void:
	for k in ["hit", "hit_run", "hit_slow", "dash_hit", "all", "wait"]: var r := blind(k, e); ok(r.at <= (1 if e == 0 else 0), "%s, %s without looking, one life: place %d after %.0f s" % [["CALM", "FAIR", "FIERCE"][e], k, r.at, r.t])
	print("%d checks, %d failed" % [n, fails]); quit(fails)
