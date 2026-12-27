extends SceneTree
# EACH TRICK ALONE (4.0): the player made of rules does nothing but this one with the puppets of the roofs. What comes of it, how long it takes, does it hurt him.   -s tests/tricks.gd -- [SECONDS] [FROM]
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Pilot := preload("res://sim/pilot.gd"); const King := preload("res://sim/king.gd"); const T := preload("res://sim/tune.gd")
func _init() -> void:
	var q := OS.get_cmdline_user_args(); var most := float(q[0]) if q.size() > 0 else 25.0; var from := int(q[1]) if q.size() > 1 else 5; var bad := 0
	for k in ["hurl", "slam", "reel_in", "up", "sew", "yoyo", "world", "meteor", "trip", "chain"]:
		var w := World.new(); w.king = true; w.build(); var p := Player.new(); p.w = w; w.again(from); p.check = from; var b := King.new(); b.setup(w, p, 1); w.again(from); p.spawn(w.checks[from]); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.tricks = [k]
		var t := 0.0; var n := {}; var x := 0.0; var down := 0; var hurt := 0; var x0: float = p.p.x; var held := 0.0
		while t < most and not p.dead:
			p.tick(pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; x = p.p.x - x0; held += T.DT * float(p.wv.q != null)
			for e in w.events:
				if e.type in ["snare", "whirl_hit", "hurl", "slam", "reel_in", "tossed", "taken", "mate_swing", "mate_gone", "stitch", "draw", "meteor", "splat", "floored", "ring_out", "bowl"]: n[e.type] = n.get(e.type, 0) + 1
				down += int(e.type == "pup_down"); hurt += int(e.type == "hurt")
			w.events.clear()
		print("%-8s down %d, hurt %d, came %.0f m, holds one %.1f s   %s" % [k, down, hurt, x, held, str(n)]); bad += int(down < 2)
	print("tricks: %d of 10 are of use" % (10 - bad)); quit(int(bad > 0))
