extends SceneTree
# WHO WALKS THE JOURNEY, and what happens to them.  godot --headless --path . -s tests/walk.gd -- [late] [runs] [rings|wheels] [from place] [first seed]
const World := preload("res://sim/world.gd")
const Player := preload("res://sim/player.gd")
const Pilot := preload("res://sim/pilot.gd")
const T := preload("res://sim/tune.gd"); const King := preload("res://sim/king.gd")
const NAMES := ["roofs", "roofs 2", "roofs 3", "roofs 4", "run 1", "run 2", "run 3", "ledge", "train", "train 2", "yard, presses, first wheel", "wheels", "furnace", "gate", "silence", "hall"]
const BEHIND := ["gate", "1 the counterweight", "2 runner, hanging one", "3 boards, his hand", "4 ropes", "5 shield, lift", "6 down with the stage", "silence", "hall"]
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var late := float(a[0]) if a.size() > 0 else 0.0; var runs := int(a[1]) if a.size() > 1 else 1; var done := 0; var sum := {}; var fell := {}; var why := {}; var total := []; var longest := 0.0; var held_n := 0; var ropes := {}
	var at0 := int(a[3]) if a.size() > 3 else 0; var r0 := int(a[4]) if a.size() > 4 else 0
	for r in range(r0, r0 + runs):
		var w := World.new(); w.king = not a.has("bull"); for q in OS.get_environment("OFF").split(",", false): w.off[q] = true
		w.build(); var p := Player.new(); p.w = w; w.again(at0); p.check = at0; var b = null; if w.king: b = King.new(); b.setup(w, p, r + 1); w.again(at0)
		p.spawn(w.checks[at0]); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.slack = late; pi.rings = a.size() > 2 and a[2] == "rings"; var rng := RandomNumberGenerator.new(); rng.seed = r + 1; var t := 0.0; var from := 0.0; var log := []; var hist := []; var alone := 0.0; var held := {}
		while t < 260 and p.p.x < w.ARENA.position.x + 4 and t - from < float(OS.get_environment("STUCK") if OS.has_environment("STUCK") else "60"):
			var i := pi.input(T.DT)
			if late > 0: hist.append(i.duplicate()); var n := int((late * 0.5 + late * 0.5 * (0.5 + 0.5 * sin(t * 1.7 + r))) / T.DT); while hist.size() > n + 1: hist.pop_front()
			if late > 0: i = _join(hist, held, rng)
			p.tick(i, T.DT); if b: b.tick(T.DT)
			w.tick(T.DT); t += T.DT; var any: bool = i.jump_p or i.thread_p or i.dash_p; alone = 0.0 if any else alone + T.DT; longest = maxf(longest, alone)
			for e in w.events: held_n += int(e.type == "held"); if e.type == "hurt": why[e.why] = why.get(e.why, 0) + 1
			if OS.has_environment("TRACE"): var q := OS.get_environment("TRACE").split(","); if p.p.x > float(q[0]) and p.p.x < float(q[1]) and int(t / T.DT) % int(q[2]) == 0: print("   %.2f %s ride %.2f at %.1f,%.1f v %.1f,%.1f %s%s x%.0f %s" % [t, ("he %s %s %.2f %.1f act %s" % [w.strong.move, w.strong.q.st, w.strong.q.t, w.strong.q.p.x - p.p.x, p.act if "act" in p else ""]) if w.strong and w.strong.q else "", w.j.t, p.p.x, p.p.y - T.HY, p.v.x, p.v.y, "G" if p.ground else "-", "T%.0f,%.0f" % [p.a.p.x, p.a.p.y] if p.a else "", i.x, "J" if i.jump else ""])
			for e in w.events: if e.type == "stay": ropes["%d %s" % [e.i, "through" if e.why == "through" else "blow"]] = ropes.get("%d %s" % [e.i, "through" if e.why == "through" else "blow"], 0) + 1
			if OS.has_environment("WHY"): for e in w.events: if e.type in ["hurt", "strong_beaten", "knot_off", "clash", "strong_open", "loosed", "kick", "strike", "crates", "boom", "fire", "gust", "cast_off", "aground", "held", "man_shot", "wind_up", "play"]: var z = w.strong.q if w.strong else null; print("   %.2f %s %s  me %.1f,%.1f v %.1f,%.1f %s  %s" % [t, e.type, e.get("why", ""), p.p.x, p.p.y - T.HY, p.v.x, p.v.y, "ground" if p.ground else "air", "he %s %s %.2f at %.1f face %.0f quick %s" % [w.strong.move, z.st, z.t, z.p.x, z.face, str(z.get("quick"))] if z else ""])
			w.events.clear()
			if p.ground: for k in w.checks.size(): if p.p.x > w.checks[k].x and k > p.check: sum[p.check] = sum.get(p.check, 0.0) + t - from; from = t; p.check = k
			if p.dead and p.dead_t > T.RETRY: fell[p.check] = fell.get(p.check, 0) + 1; log.append("%.0f,%.0f" % [p.p.x, p.p.y]); w.again(p.check); p.spawn(w.checks[p.check]); hist.clear(); if log.size() > 40: break
		if p.p.x >= w.ARENA.position.x + 4: done += 1; total.append(snappedf(t, 0.1))
		if p.p.x < w.ARENA.position.x + 4: print("     puppets ", w.puppets.list.map(func(z): return [z.kind, z.st, snappedf(z.t, 0.1), snappedf(z.p.x, 0.1), snappedf(z.p.y, 0.1)]), " beat ", w.puppets.beat, " safe ", p.safe, " alone ", p.alone, " hit_t ", p.hit_t)
		if runs == 1 or p.p.x < w.ARENA.position.x + 4: print("  run %d: %.1f s, stands at %.0f,%.0f, fell %d %s" % [r, t, p.p.x, p.p.y, log.size(), str(log.slice(0, 12))])
	total.sort(); print("  falls caught: %d   his ropes: %s" % [held_n, str(ropes)]); print("late %.2f: %d of %d arrive, %s s; longest without a press %.1f s; hurt by %s" % [late, done, runs, str(total), longest, str(why)])
	var names := NAMES if a.has("bull") else NAMES.slice(0, 13) + BEHIND; for k in names.size() - 1: print("  %-28s %5.1f s   lost %d" % [names[k], sum.get(k, 0.0) / runs, fell.get(k, 0)])
	quit()
## hands that are late and now and then forget
func _join(h: Array, held: Dictionary, rng: RandomNumberGenerator) -> Dictionary:
	var i: Dictionary = h[0].duplicate()
	for k in ["jump", "thread", "dash", "hit"]:
		if i[k + "_p"]: held[k] = rng.randf() < 0.08
		if held.get(k, false): i[k] = false; i[k + "_p"] = false
	return i
