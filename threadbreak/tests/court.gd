extends SceneTree
# godot --headless --path . -s tests/court.gd -- STYLE FIGHTS [LATE] [SEED]   : how the fight against THE PUPPET KING goes, for scripts (they are no people). Blind ones: masher camper waiter hopper
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd"); const Pilot := preload("res://sim/pilot_king.gd")
func _init() -> void:
	var q := OS.get_cmdline_user_args(); var style: String = q[0] if q.size() > 0 else "mix"; var N := int(q[1]) if q.size() > 1 else 8; var late := float(q[2]) if q.size() > 2 else 0.2; var from := int(q[3]) if q.size() > 3 else 0
	var won := 0; var time := 0.0; var hurt := {}; var by := {}; var hearts := 0; var opened := 0.0; var all := 0.0; var phases := [0, 0, 0]; var left := []; var tells := {}; var at := [0.0, 0.0, 0.0]; var tosses := 0; var gap := 0.0; var chance := 0.0; var spent := {}; var gaps := []; var bowls := 0; var pups := 0; var parry := 0; var since := {}; var idle := {}
	for k in range(from, from + N):
		var w := World.new(); w.king = true; w.build(); var p := Player.new(); p.w = w; var b := King.new(); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = late; pi.style = style; pi.rng.seed = k + 1; b.grade = int(q[4]) if q.size() > 4 else 0; w.puppets.on = not OS.has_environment("NOPUP"); w.ease = int(q[5]) if q.size() > 5 else 1; if w.ease != 1: p.most = [6, 4, 3][w.ease]
		if OS.has_environment("CUT"): w.stays.mask(127)
		w.again(w.hall()); p.spawn(Vector2(487, 4)); var t := 0.0; var r := RandomNumberGenerator.new(); r.seed = k + 1; var hit := 0.0; var jump := 0.0
		while t < 240 and not p.dead and b.hp > 0:
			var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}
			if style in ["masher", "camper", "waiter", "hopper"]:
				hit -= T.DT; jump -= T.DT; if hit <= 0 and style != "waiter": hit = 0.12 + r.randf() * 0.12; i.hit_p = true
				i.x = signf(b.x - p.p.x) if style in ["masher", "hopper"] else -1.0 if p.p.x > 483.2 else 0.0
				if t < 2.0 and p.p.x < 488: i.x = 1.0
				if jump <= 0 and style in ["masher", "hopper"]: jump = 0.35 + r.randf() * 0.4; i.jump_p = true
				i.jump = jump > 0.15
			else: i = pi.input(T.DT)
			p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; if b.on: all += T.DT; at[b.phase] += T.DT; opened += T.DT * float(b.open()); gap += T.DT * float(b.on); chance += T.DT * float(b.on and (b.open() or w.puppets.alive().any(func(z): return z.st != "come" and absf(z.p.x - p.p.x) < 12.0))); if b.on: var sk: String = b.st.trim_prefix("tell_") if b.st != "stuck" else "OPEN"; spent[sk] = spent.get(sk, 0.0) + T.DT; var al: Array = w.puppets.alive(); var nd := 99.0; for z in al: nd = minf(nd, absf(z.p.x - p.p.x)); var why := "%s / %s" % [sk, "no puppet" if al.is_empty() else "one near" if nd < 5 else "one far"]; since[why] = since.get(why, 0.0) + T.DT
			for e in w.events:
				if e.type == "hurt": hurt[e.why] = hurt.get(e.why, 0) + 1
				if e.type == "tell": tells[e.k] = tells.get(e.k, 0) + 1
				if e.type == "toss": tosses += 1
				if e.type == "guard": parry += 1
				if e.type in ["boss_hit", "clank", "pup_hit", "parry", "bowl"] and gap > 0.0: 
					if gap > 4.0: for z in since: idle[z] = idle.get(z, 0.0) + since[z]
					gaps.append(gap); gap = 0.0; since = {}
				bowls += int(e.type == "bowl"); pups += int(e.type == "pup_down")
			w.events.clear()
		for z in b.hitby: by[z] = by.get(z, 0.0) + b.hitby[z]
		if b.hp <= 0: won += 1; time += t; hearts += p.hearts
		else: phases[b.phase] += 1; left.append(int(b.hp))
	var sum := 0.0; for z in by: sum += by[z]
	for z in by: by[z] = int(100 * by[z] / sum)
	print("court %-7s late %.2f: won %d of %d in %.0f s, hearts left %.1f, lost in %s with %s left, open %.0f %%, s in each part %s, tosses %d, parries %d" % [style, late, won, N, time / maxf(1, won), float(hearts) / maxf(1, won), phases, left, 100 * opened / maxf(1, all), at.map(func(z): return int(z / N)), tosses, parry])
	print("      hurt by %s   told %s   cut with %%: %s" % [hurt, tells, by]); gaps.sort(); var long := 0.0; for z in gaps: if z > 4.0: long += z
	print("      something to hit %d %% of the time; between two blows that land: middle %.2f s, longest %.1f s, %d %% of the fight in gaps over 4 s; puppets down %.1f a fight, bowled %.1f\n      time %%: %s" % [int(100 * chance / maxf(1, all)), gaps[gaps.size() / 2] if gaps.size() else 0.0, gaps[-1] if gaps.size() else 0.0, int(100 * long / maxf(1, all)), float(pups) / N, float(bowls) / N, spent.keys().map(func(z): return "%s %d" % [z, int(100 * spent[z] / maxf(1, all))])]); quit()
	var il := idle.keys(); il.sort_custom(func(a, b): return idle[a] > idle[b]); print("      in the long gaps, s a fight: ", ", ".join(il.slice(0, 9).map(func(z): return "%s %.1f" % [z, idle[z] / N])))
