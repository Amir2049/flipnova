extends SceneTree
# godot --headless --path . -s tests/onebutton.gd -- mash|air|nothread|full FROM..   : a place of the way with one habit only. mash = walks up to whoever is near and hammers HIT; air = the same with JUMP between; full = the pilot as he is
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Pilot := preload("res://sim/pilot.gd"); const King := preload("res://sim/king.gd"); const T := preload("res://sim/tune.gd")
func _init() -> void:
	var q := OS.get_cmdline_user_args(); var how: String = q[0]
	for fi in range(1, q.size()):
		var from := int(q[fi]); var tot := {"down": 0, "hurt": 0, "died": 0, "passed": 0, "strong": 0, "t": 0.0}; var kinds := {}; var how_ := {}; var lastb := ""
		for r in 3:
			var w := World.new(); w.king = true; w.build(); var p := Player.new(); p.w = w; w.again(from); p.check = from; var b := King.new(); b.setup(w, p, r + 1); w.again(from); p.spawn(w.checks[from]); var pi := Pilot.new(); pi.w = w; pi.pl = p
			var goal: float = w.checks[from + 1].x if from + 1 < w.checks.size() else w.ARENA.position.x + 4; var t := 0.0; var last := {}
			while t < 45.0:
				var i := pi.input(T.DT)
				if how == "nothread": i.thread = false; i.thread_p = false
				if how in ["mash", "air", "launch"]:
					var near = null
					for z in w.puppets.list: if z.st not in ["dead", "gone", "down"] and absf(z.p.x - p.p.x) < 15.0 and absf(z.p.y - p.p.y) < 7.0 and (near == null or absf(z.p.x - p.p.x) < absf(near.p.x - p.p.x)): near = z
					if near:
						for k in ["jump", "thread", "dash"]: i[k] = false; i[k + "_p"] = false
						i.x = signf(near.p.x - p.p.x) if absf(near.p.x - p.p.x) > 1.2 else 0.0; i.y = float(how == "launch"); i.hit = int(t * 14.0) % 2 == 0; i.hit_p = i.hit and not last.get("hit", false)
						if how == "air" and fmod(t, 0.9) < 0.2: i.jump = true; i.jump_p = not last.get("jump", false)
				last = i; p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT
				for e in w.events:
					if e.type == "swing": lastb = e.id
					if e.type == "pup_down": tot.down += 1; var kk: String = e.why + "/" + lastb; how_[kk] = how_.get(kk, 0) + 1
					if e.type == "hurt": tot.hurt += 1; kinds[e.why] = kinds.get(e.why, 0) + 1
					if e.type == "strong_beaten": tot.strong += 1
				w.events.clear()
				if p.dead and p.dead_t > T.RETRY: tot.died += 1; w.again(from); p.spawn(w.checks[from])
				if p.p.x > goal and p.ground: tot.passed += 1; break
			tot.t += t / 3.0
		print("%s from %d: passed %d of 3 in %.0f s, down %d, hurt %d, died %d, strong beaten %d %s by %s" % [how, from, tot.passed, tot.t, tot.down, tot.hurt, tot.died, tot.strong, str(kinds), str(how_)])
	quit()
