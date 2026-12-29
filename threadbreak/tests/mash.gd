extends "res://tests/duel.gd"
# godot --headless --path . -s tests/mash.gd -- EASE SECONDS : somebody who only presses HIT, as fast as a thumb goes. What does it bring him? (the owner, 2026-12-29: "I only spam")
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var ease_ := int(a[0]) if a.size() else 1; var most := float(a[1]) if a.size() > 1 else 90.0
	for k in ["stands", "walks to him", "and dashes"]:
		fresh(0, ease_, false); s.rng.seed = 9; var t := 0.0; var pressed := 0; var c := {}; var deaths := 0; var far_ := 0.0; var fars := 0; var gone := 0.0; var was: float = h.hp; var place_ := 0; var safe_ := 0.0; var fight_ := 0.0
		while t < most and not s.over:
			var o := hit({"hit_p": fmod(t, 0.16) < T.DT}); pressed += int(o.hit_p); if k != "stands": o["x"] = signf(h.p.x - p.p.x) if absf(h.p.x - p.p.x) > 1.6 else 0.0
			if k == "and dashes": o["dash_p"] = fmod(t, 0.9) < T.DT
			var d: float = h.p.distance_to(p.p); var ev := step(press(o)); t += T.DT; if s.act.is_empty(): fight_ += T.DT; safe_ += T.DT if p.safe > 0.0 else 0.0
			for e in ev: c[e.type] = c.get(e.type, 0) + 1; if e.type in ["strike", "blow"]: fars += 1; far_ += d
			if s.at == place_: gone += maxf(0.0, was - h.hp) / maxf(1.0, h.HP)
			was = h.hp; place_ = s.at; if s.at > p.check: p.check = s.at
			if p.dead and p.dead_t > T.RETRY: deaths += 1; w.again(p.check); p.spawn(w.checks[p.check]); was = h.hp
		print("%-13s %3.0f s  presses %d  blows that landed %d  hearts lost %d  lives %d  place %d  his strength taken %.0f %% of a place  cannot be hurt %.0f %% of the time" % [k, t, pressed, c.get("strike", 0) + c.get("blow", 0) + c.get("rain", 0), c.get("hurt", 0), deaths, s.at, gone * 100.0, safe_ / maxf(0.1, fight_) * 100.0])
	quit(0)
