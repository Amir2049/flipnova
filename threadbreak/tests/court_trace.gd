extends SceneTree
# what he did in the last second before he was hurt: -- STYLE SEED [WHY]
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd"); const Pilot := preload("res://sim/pilot_king.gd")
func _init() -> void:
	var q := OS.get_cmdline_user_args(); var w := World.new(); w.king = true; w.build(); var p := Player.new(); p.w = w; var b := King.new(); var k := int(q[1]); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.style = q[0]; pi.rng.seed = k + 1; w.again(w.hall()); p.spawn(Vector2(177, 4)); var t := 0.0; var log := []; var z := 0; var why: String = q[2] if q.size() > 2 else ""
	while t < 200 and not p.dead and b.hp > 0:
		var i := pi.input(T.DT); p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; z += 1
		if z % 12 == 0: log.append("%6.2f %-10s %.2f tx %.1f hand %.1f,%.1f | he %.1f,%.1f v %.0f,%.0f %s%s | x %d thr %s dash %s jump %s hit %s" % [t, b.st, b.t, b.cur.tx, b.cur.p.x, b.cur.p.y, p.p.x, p.p.y, p.v.x, p.v.y, "floor " if p.ground else "", "ring " if p.a else "", i.x, i.thread, i.dash, i.jump, i.hit]); if log.size() > 12: log.pop_front()
		for e in w.events: if e.type == "hurt" and (why == "" or e.why == why): print("--- ", e.why, " ", t); for l in log: print(l)
		w.events.clear()
	print("end %.0f hp %d" % [t, b.hp]); quit()
