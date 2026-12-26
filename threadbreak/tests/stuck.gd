extends SceneTree
# GODOT --headless --path . -s tests/stuck.gd -- TRACK SEED LATE : where a runner stays on one spot for more than 4 s, and what is around him
const Race := preload("res://sim/race.gd"); const Runner := preload("res://sim/runner.gd"); const T := preload("res://sim/tune.gd")
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var r := Race.new(); r.setup(int(a[0]), "normal"); var l = r.lanes[0]; var b := Runner.new(); b.setup(l.w, l.pl, int(a[1]), float(a[2]), 0.05, 0.5); var at := [0.0, 0.0]; var since := [0.0, 0.0]; var n := 0
	while not r.over and r.t < 100 and n < 12:
		r.tick(b.input(T.DT) if r.t >= 0 else r.idle(), T.DT)
		for k in 2:
			r.lanes[k].w.events.clear(); var p = r.lanes[k].pl; if absf(p.p.x - at[k]) > 3: at[k] = p.p.x; since[k] = r.t
			elif r.t - since[k] > 4.0 and r.lanes[k].time < 0 and r.t > 2:
				n += 1; since[k] = r.t; var q := ""; for z in r.lanes[k].w.pieces: if z[0] < p.p.x: q = z[1]
				print("lane %d stuck at %s t %.1f v %s ground %s a %s aim %s piece %s dead %s" % [k, str(p.p), r.t, str(p.v), p.ground, p.a.p if p.a else null, p.aim.p if p.aim else null, q, p.dead]); for s in r.lanes[k].w.solids: if absf(s.r.get_center().x - p.p.x) < s.r.size.x / 2 + 9: print("     ", s.kind, " ", s.r.position, " to ", s.r.end)
	print("times ", r.lanes[0].time, " ", r.lanes[1].time); quit()
