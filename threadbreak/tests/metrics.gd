extends SceneTree
# HOW FAR HE REALLY GETS, measured with his own physics (level-design skill: size every gap in these, not in guesses), and what the way asks of him.
#   godot --headless --path . -s tests/metrics.gd
const World := preload("res://sim/world.gd")
const Player := preload("res://sim/player.gd")
const Pilot := preload("res://sim/pilot.gd")
const T := preload("res://sim/tune.gd")
## the journey as it is planned (docs/2026-12-26-journey.md): name, kind, how tense 0..1, seconds for a player, metres
const BEATS := [["roofs: run, jump, one thread", "teach", 0.15, 15, 130], ["roofs: thread after thread", "run", 0.45, 14, 220], ["the ledge: the beast far below", "rest", 0.10, 6, 40],
	["the train: get on, stay on", "teach", 0.40, 12, 150], ["the train: signals, gaps, it rams the last car", "run", 0.75, 16, 200], ["the yard: the bridge falls behind him", "rest", 0.20, 6, 40],
	["the factory: one press, one cog", "teach", 0.35, 12, 60], ["the factory: up between the cogs", "run", 0.65, 18, 70], ["the furnace: fire from below, slingshots up", "run", 0.85, 14, 70], ["the gate: silence, hearts back", "rest", 0.15, 6, 30], ["the hall", "climax", 1.0, 60, 46]]
const NOW := [["run, jump, thread", "teach", 0.2, 5, 60], ["thread after thread, slingshot, gate", "run", 0.6, 9, 116], ["the hall", "climax", 1.0, 60, 46]]
## what is wrong with a rhythm: nothing taught first, no rest before the end, too long tense, a high point that is not higher than the last
func rhythm(b: Array) -> PackedStringArray:
	var out := PackedStringArray(); var run := 0; var peak := 0.0; if b[0][1] != "teach": out.append("it does not begin by teaching")
	for i in b.size():
		run = run + 1 if b[i][2] >= 0.7 else 0; if run > 2: out.append("%s: no breath" % b[i][0])
		if b[i][1] == "climax" and b[i - 1][1] != "rest": out.append("%s: no rest before it" % b[i][0])
		if b[i][1] not in ["run", "climax"]: continue
		if b[i][2] <= peak: out.append("%s: not higher than the one before" % b[i][0])
		peak = maxf(peak, b[i][2])
	return out
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}; i.merge(o, true); return i
func body() -> Array: var w := World.new(); w.box(-300, 300, -4, 0); w.kill_y = -99; var p := Player.new(); p.w = w; p.spawn(Vector2.ZERO); return [w, p]
## one jump at full speed: [how high, how far, how long]. `hold` = s the button is held, `dash` = s after the start he dashes
func leap(hold: float, dash := -1.0) -> Array:
	var g := body(); var p = g[1]
	for k in 60: p.tick(press({"x": 1.0}), T.DT)
	var x0: float = p.p.x; var y0: float = p.p.y; var top := 0.0; var t := 0.0; p.tick(press({"x": 1.0, "jump": true, "jump_p": true}), T.DT); t = T.DT
	while not p.ground and t < 3: p.tick(press({"x": 1.0, "jump": t < hold, "dash_p": dash >= 0 and absf(t - dash) < T.DT * 0.5}), T.DT); t += T.DT; top = maxf(top, p.p.y - y0)
	return [top, p.p.x - x0, t]
## off a roof onto one thread, let go when it is best, down on the same height
func swing(h: float) -> float:
	var best := 0.0
	for deg in range(20, 80, 5):
		var w := World.new(); w.box(-300, 0, -40, 0); w.box(4.0, 300, -40, -30); w.anchor(6.5, h); w.kill_y = -99; var p := Player.new(); p.w = w; p.spawn(Vector2(-8, 0)); var t := 0.0; var used := false
		while t < 6:
			var i := press({"x": 1.0}); if p.ground and p.p.x > -0.8 and p.p.x < 0: i.jump = true; i.jump_p = true
			i.jump = p.v.y > 0 and not used
			if not p.ground and p.p.x > 0.8 and not used: i.thread = true; i.thread_p = p.a == null
			if p.a: var n: Vector2 = p.p - p.a.p; if n.x > 0 and rad_to_deg(atan2(n.x, -n.y)) > deg: used = true; i.thread = false
			p.tick(i, T.DT); w.tick(T.DT); t += T.DT
			if used and p.v.y < 0 and p.p.y < T.HY: best = maxf(best, p.p.x); break
	return best
func _init() -> void:
	var full := leap(9.0); var hop := leap(0.02); var far := leap(9.0, 0.36)
	print("jump held: %.2f m high, %.1f m far, %.2f s | tapped: %.2f m high, %.1f m far | with a dash: %.1f m far" % [full[0], full[1], full[2], hop[0], hop[1], far[1]])
	print("one thread off a roof (ring 6.5 m out): %s" % ", ".join([7.0, 9.0, 11.0].map(func(h): return "%.0f m up: %.1f m far" % [h, swing(h)])))
	# what the roofs ask: gaps between floors, as a share of what he can
	var w := World.new(); w.build(); var fl := w.solids.filter(func(s): return s.kind == "solid" and s.r.end.x < -230 and s.r.end.y < -30 and s.r.size.x > 3.6); fl.sort_custom(func(a, b): return a.r.position.x < b.r.position.x); var end := -99.0; var y := 0.0
	for s in fl:
		if s.r.position.x > end + 0.5 and end > -90: var gap: float = s.r.position.x - end; var n := w.anchors.filter(func(a): return a.p.x > end - 2 and a.p.x < s.r.position.x + 2).size(); print("  gap at %.0f: %.0f m, %+.0f up, %d rings%s" % [end, gap, s.r.end.y - y, n, "" if n else ", %.0f %% of a jump" % (100 * gap / full[1])])
		end = maxf(end, s.r.end.x); y = s.r.end.y
	# the rhythm: ten metres after ten metres, how fast, how much in the air, how many presses
	var p := Player.new(); p.w = w; p.spawn(w.checks[0]); var pi := Pilot.new(); pi.w = w; pi.pl = p; var t := 0.0; var B := {}
	while t < 170 and p.p.x < 176:
		var i := pi.input(T.DT); p.tick(i, T.DT); w.tick(T.DT); t += T.DT; var k := int(floorf(p.p.x / 15.0)); if not B.has(k): B[k] = [0.0, 0.0, 0.0, 0]
		B[k][0] += T.DT; B[k][1] += p.speed() * T.DT; B[k][2] += T.DT * int(not p.ground)
		for q in ["jump_p", "thread_p", "dash_p", "hit_p"]: if i[q]: B[k][3] += 1
	print("the journey %.1f s:" % t)
	for k in B: print("  %4d m: %.1f s, %4.1f m/s, %3.0f %% in the air, %d presses" % [k * 15, B[k][0], B[k][1] / B[k][0], 100 * B[k][2] / B[k][0], B[k][3]])
	for q in [["the old way", NOW], ["the journey", BEATS]]: var r := rhythm(q[1]); print("rhythm, %s: %d s before the hall, %s" % [q[0], q[1].slice(0, -1).reduce(func(a, b): return a + b[3], 0), "fine" if r.is_empty() else str(r)])
	quit()
