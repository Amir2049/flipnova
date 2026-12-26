extends SceneTree
# DOES THE WORD COME AT THE RIGHT MOMENT? Somebody who stands on the train and presses JUMP so long after "JUMP!" stands in the picture: how many low bars hit him?  godot --headless --path . -s tests/bars.gd
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const T := preload("res://sim/tune.gd")
func _init() -> void:
	var now: float = float(OS.get_environment("NOW")) if OS.has_environment("NOW") else load("res://main.gd").NOW
	for react in [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]:
		var hit := 0; var all := 0; var which := []
		for x in 3:
			for run in [0.0, 1.0]:
				var w := World.new(); w.build(); var p := Player.new(); p.w = w; w.again(8); p.check = 8; p.spawn(w.checks[8]); var t := 0.0; var press := -1.0; var seen := false
				p.p = Vector2(-160.0 + x * 28, w.j.TOP + T.HY + 0.02)
				while t < 14:
					var near := 9.0
					for q in w.j.arms(): var s: float = (q[0].position.x - p.p.x) / maxf(4.0, w.j.V * maxf(0.3, w.j.fast()) + p.v.x); if q[1] == "low" and s > -0.05: near = minf(near, s)
					if near < now and not seen: seen = true; press = t + react; all += 1
					if near > 2: seen = false
					var i := {"x": 0.0, "y": 0.0, "jump": press >= 0 and t >= press and t < press + 0.25, "jump_p": press >= 0 and t >= press and t - T.DT < press, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false, "hit": false, "dash": false}
					i.x = run * (1.0 if fmod(t, 1.2) < 0.6 else -1.0); p.tick(i, T.DT); w.tick(T.DT); t += T.DT
					for e in w.events: if e.type == "hurt" and e.why == "signal_low": hit += 1; which.append("%s%d@%.1f h%.1f %s" % ["run" if run else "still", x, t, p.p.y - T.HY - w.j.TOP, "G" if p.ground else ""])
					w.events.clear(); p.hearts = 4; p.dead = false
		print("presses %.1f s after the word: %d of %d low bars hit him %s" % [react, hit, all, str(which) if OS.has_environment("MORE") else ""])
	quit()
