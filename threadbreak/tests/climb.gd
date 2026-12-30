extends SceneTree
# godot --headless --path . -s tests/climb.gd   : WALLS, PINCUSHIONS, THE SCARF (sim/climb.gd) and the first part of the way that is built of them (sim/journey.gd _heights)
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(at := Vector2(-762, -46), feet := true) -> void: w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at if feet else at - Vector2(0, T.HY)); p.safe = 0.0; seen = []
func run(s: float, o := {}, stop := Callable()) -> bool:
	var u := 0.0
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop.is_valid() and stop.call(): return true
	return not stop.is_valid()
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func feet() -> float: return p.p.y - T.HY
func _init() -> void:
	pads(); walls(); kicks(); scarf(); needles(); only_here(); place()
	print("climb: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)
func pads() -> void:
	fresh(); var s = w.j.pads[0]; var top: float = s.r.end.y; var hs := []
	for held in [false, true]:
		fresh(Vector2(s.r.get_center().x, top + 2.0)); p.ground = false; var high := -999.0; var o := {"jump": held}; run(0.5, o, func(): return got("boing") > 0); ok(got("boing") == 1, "a pincushion throws him (JUMP held: %s)" % held); ok(not p.ground, "  he does not stand on it")
		var u := 0.0
		while u < 0.8: run(T.DT, o); u += T.DT; high = maxf(high, feet())
		hs.append(high - top)
	ok(hs[0] > 8.0, "it carries him over a wall of 7 m: %.1f m" % hs[0]); ok(hs[1] > hs[0] + 0.6, "JUMP held is higher: %.1f m" % hs[1])
	fresh(Vector2(s.r.get_center().x, top + 2.0)); p.ground = false; p.dash_ok = false; run(0.4, {}, func(): return got("boing") > 0); ok(p.dash_ok, "and gives the dash back")
## into the wall of the lone climb, in the air beside it
func at_wall(y := -38.0) -> void: fresh(Vector2(-694.45, y)); p.ground = false; p.v = Vector2(0, -3)
func walls() -> void:
	at_wall(); run(0.10, {"x": 1.0}); var y0 := feet(); ok(p.cl.side == 1.0 and got("grip") == 1, "pushed to a wall he takes hold"); run(0.5, {"x": 1.0}); ok(feet() - y0 > 1.8 and feet() - y0 < 2.8, "and climbs: %.2f m in half a second" % (feet() - y0)); ok(got("grip") == 1, "one grip, not one each step")
	var up := run(3.0, {"x": 1.0}, func(): return p.ground); ok(up and absf(feet() + 31.0) < 0.05, "over the top he stands on it (%.1f)" % feet()); ok(got("vault") == 1, "with one swing of his legs")
	at_wall(-34.0); y0 = feet(); run(0.8); ok(y0 - feet() > 4.0, "without the stick he falls: a wall takes nobody who does not want it")
	at_wall(-34.0); run(0.1, {"x": 1.0}); y0 = feet(); run(0.3, {"x": 0.45, "y": -0.89}); ok(y0 - feet() > 1.5, "stick down: he slides fast (%.1f m)" % (y0 - feet()))
	at_wall(-34.0); p.dash_ok = false; run(0.1, {"x": 1.0}); ok(p.dash_ok, "the wall gives the dash back")
	at_wall(-34.0); p.v.y = 12.0; run(0.05, {"x": 1.0}); ok(p.v.y > 8.0, "going up fast the wall does not slow him")
func kicks() -> void:
	at_wall(-36.0); run(0.1, {"x": 1.0}); run(0.02, {"x": 1.0, "jump": true, "jump_p": true}); ok(got("kick_off") == 1 and p.v.x < -8.0 and p.v.y > 13.0, "JUMP on a wall: off it and up (%.1f, %.1f)" % [p.v.x, p.v.y]); run(0.1, {"x": 1.0, "jump": true}); ok(p.v.x < -5.0, "holding on to the stick does not take him back at once")
	# in the chimney: only JUMP, each time he touches
	fresh(Vector2(-685.4, -31)); w.j.needles.clear(); run(0.05); run(0.3, {"x": 1.0, "jump": true, "jump_p": true}); var u := 0.0; var jumps := 0
	while u < 6.0 and feet() < -10.6:
		var on: bool = p.cl.side != 0 and not p.ground and p.cl.kick_t <= 0; var o := {"jump": true}; if on: run(T.DT, {}); u += T.DT; o.jump_p = true; jumps += 1
		run(T.DT * 2, o); u += T.DT * 2
	ok(feet() >= -10.6, "wall to wall with JUMP alone, no stick: %.0f m in %.1f s, %d kicks" % [feet() + 31, u, jumps]); ok(20.0 / u > 1.3 * p.cl.N.up, "faster than climbing")
	at_wall(-36.0); p.p.x -= 1.5; run(0.02, {"jump": true, "jump_p": true}); ok(got("kick_off") == 0, "far from a wall there is no second jump")
	fresh(Vector2(-684.3, -24)); w.j.needles.clear(); p.ground = false; p.v = Vector2(0, -3); run(0.1, {"x": 1.0}); var y0 := feet(); run(0.5, {"x": 1.0}); ok(p.cl.side == 1.0 and feet() < y0 - 0.4 and feet() > y0 - 1.2, "those two are too smooth to climb: he slides %.1f m in half a second, time to look" % (y0 - feet()))
	fresh(Vector2(-684.3, -12.2)); w.j.needles.clear(); p.ground = false; p.v = Vector2(0, -1); ok(run(1.5, {"x": 1.0}, func(): return p.ground) and absf(feet() + 10.0) < 0.05, "but the edge of a smooth one he takes, and is up")
func scarf() -> void:
	fresh(Vector2(-680, -10)); p.ground = false; p.p = Vector2(-672, 0); p.v = Vector2(9, 0); p.coyote = 0.0; run(0.4, {"x": 1.0}); run(0.6, {"x": 1.0, "jump": true, "jump_p": true}); ok(got("sail") == 1 and absf(p.v.y + p.cl.N.fall) < 0.4, "JUMP in the air opens the scarf: he sinks at %.1f" % -p.v.y); ok(p.v.x > 10.5, "and sails faster than he runs: %.1f" % p.v.x)
	run(0.3, {"x": 1.0}); ok(p.v.y < -10.0 and not p.cl.wings, "let go: he falls again (%.1f)" % p.v.y)
	fresh(Vector2(-762, -46)); run(0.1); run(0.7, {"jump": true, "jump_p": true}); ok(got("sail") == 0, "one long press from the floor is a jump, no scarf")
func needles() -> void:
	fresh(); var q = w.j.needles[0]; var u := 0.0; var t0 := -1.0; var hit := -1.0
	fresh(Vector2(-686.2, -24.7)); q = w.j.needles[0]; ok(q.y == -24.0, "the first needle")
	while u < 3.0 and hit < 0:
		p.p = Vector2(-686.2, q.y); p.v = Vector2.ZERO; p.safe = 0; run(T.DT); u += T.DT; if q.st == "tell" and t0 < 0: t0 = u
		if got("hurt") > 0: hit = u
	ok(hit > 0 and hit - t0 > 0.7, "a needle shows itself %.2f s before it comes" % (hit - t0)); ok(w.j.needles.all(func(z): return z.every - w.j.PINS.tell - w.j.PINS.out - w.j.PINS.stay - w.j.PINS.back > 0.8), "and leaves time to pass")
func only_here() -> void:
	fresh(Vector2(w.ARENA.position.x + 6, w.ARENA.position.y + 5)); p.ground = false; run(0.05); ok(not p.cl.may(), "nothing of it in the king's hall")
	w = World.new(); w.build(); p = Player.new(); p.w = w; p.spawn(w.checks[0]); ok(not p.cl.may() and w.j.needles.is_empty(), "nor on the old way to the beast"); ok(w.checks[0] == Vector2(-650, -36), "  which starts where it always did")
func place() -> void:
	fresh(); ok(w.checks[0].x < -750, "the way starts at the foot of it"); var up := 0.0; for s in w.solids: if s.r.end.x < -676 and s.r.position.x > -745 and s.kind == "solid" and s.pad == 0: up = maxf(up, s.r.end.y + 46)
	ok(up >= 30, "it goes up %.0f m" % up)
	fresh(Vector2(-721.8, -40)); p.ground = false; p.stood_on = w.solids.filter(func(s): return s.on and absf(s.r.end.y + 38.4) < 0.01)[0]; p.hearts = p.most; run(1.6, {}, func(): return got("held") > 0 or p.dead); ok(got("pins") == 1 and got("held") == 1 and p.hearts == p.most, "in the pit of pins: the thread snatches him out, no heart gone"); run(1.5); ok(not p.dead and p.p.x < -729, "  to where he stood (%.0f)" % p.p.x)
