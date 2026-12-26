extends SceneTree
# godot --headless --path . -s tests/trace.gd -- SEED REACT FROM TO : one fight, ten lines a second
const T := preload("res://sim/tune.gd"); const R := preload("res://tests/run.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd")
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var w := World.new(); w.build(); var p := Player.new(); p.w = w; var b := Boss.new(); b.setup(w, p, int(a[0])); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = float(a[1]); p.spawn(Vector2(177, 4)); var k := 0
	while k < 120 * float(a[3]) and not p.dead and b.hp > 0:
		p.tick(pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); k += 1
		if k > 120 * float(a[2]) and k % 12 == 0: print("%.1f me %.1f,%.1f v %.0f,%.0f %s%s hit %.2f | %s %.2f x %.1f face %d vx %.0f hp %d | %s" % [k / 120.0, p.p.x, p.p.y - 4.72, p.v.x, p.v.y, "G" if p.ground else "-", "A" if p.a else "", p.hit_t, b.st, b.t, b.x, b.face, b.vx, b.hp, " ".join(w.events.filter(func(e): return w.time - e.t < 0.099).map(func(e): return e.type + ("=" + str(int(e.dmg)) if e.has("dmg") else "") + (":" + str(e.why) if e.has("why") else "")))])
	print("end ", k / 120.0, " ", w.events.slice(-4)); quit()
