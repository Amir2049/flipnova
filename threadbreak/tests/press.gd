extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/press.gd [-- keys|glass] [plan ...]   : the plans of tests/hand.gd played on the real game with real events: keys of a keyboard, or two thumbs on the glass
# Nothing here writes into the rules: an event goes in where the system would send it, main.gd reads it, the rules answer. On the glass there is one finger left (the stick) and one right (one button at a time).
const HUD := 0.20      # the bar with the ropes and its line end here
var bad := 0; var all := 0; var m; var glass := false; var seen := []; var was := {}; var right := ""; var most := 0; var presses := {}; var why := []; var high := 1.0      # how near his head came to the upper edge while he was up there (0 = the edge)
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + ("GLASS " if glass else "KEYS  ") + t)
func key(code: int, on: bool) -> void: var e := InputEventKey.new(); e.physical_keycode = code; e.keycode = code; e.pressed = on; Input.parse_input_event(e)
func touch(id: int, at: Vector2, on: bool) -> void: var e := InputEventScreenTouch.new(); e.index = id; e.position = at; e.pressed = on; m._input(e)
func drag(id: int, at: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = id; e.position = at; m._input(e)
func send(o: Dictionary) -> void:
	for k in ["jump", "thread", "dash", "hit"]:
		if o[k] == was.get(k, false): continue
		if o[k]: presses[k] = presses.get(k, 0) + 1
		if not glass: key(m.prefs.keys[k], o[k])
		else:
			var c: Vector2 = m.hud.btn[k].c
			if o[k]: most = maxi(most, 1 + int(right != "")); right = k; touch(1, c, true)
			elif right == k: touch(1, c, false); right = ""
	if not glass:
		for q in [["x", 1.0, KEY_D], ["x", -1.0, KEY_A], ["y", 1.0, KEY_W], ["y", -1.0, KEY_S]]: var on: bool = o[q[0]] * q[1] > 0.5; if on != (float(was.get(q[0], 0.0)) * q[1] > 0.5): key(q[2], on)
	else:
		var u: float = m.hud.size.y / 720.0; var c := Vector2(170 * u, m.hud.size.y - 150 * u); var d := Vector2(o.x, -o.y); var d0 := Vector2(was.get("x", 0.0), -float(was.get("y", 0.0)))
		if d != d0: if d == Vector2.ZERO: touch(0, c, false)
		if d != d0 and d != Vector2.ZERO: if d0 == Vector2.ZERO: touch(0, c, true)
		if d != d0 and d != Vector2.ZERO: drag(0, c + d.limit_length(1.0) * 90 * u)
	was = o.duplicate()
func frame() -> void:
	m.heard = []; await process_frame; if m.pl.air.after < 3.0: high = minf(high, m.hud.on_screen(Vector3(m.pl.p.x, m.pl.p.y + 1.0, 0.0)).y / m.hud.size.y)
	for e in m.heard: seen.append(e); if e.type == "hurt": why.append("%s at %.1f" % [e.get("why", ""), m.pl.p.x])
## one plan from the place before THE STORM
func play(name_: String, longest := 12.0) -> void:
	m.beast_now(m.SPAR); for i in 40: await process_frame
	seen.clear(); why.clear(); high = 1.0; presses.clear(); most = 0; var h = load("res://tests/hand.gd").new(); h.pl = m.pl; h.w = m.w; h.b = m.boss; h.name_ = name_; var t := 0.0
	while not h.done() and t < longest: send(h.input(1.0 / 60.0)); await frame(); t += 1.0 / 60.0; if OS.has_environment("TRACE") and int(t * 60) % maxi(1, int(OS.get_environment("TRACE"))) == 0: print("  %.2f plan %d he %s v %s %s %s | %s" % [t, h.i, m.pl.p.snapped(Vector2(0.1, 0.1)), m.pl.v.snapped(Vector2(0.1, 0.1)), m.pl.id, m.pl.mind.now.id, " ".join(h._men().map(func(q): return "%.1f,%.1f %s" % [q.p.x, q.p.y + 38.6, q.st]))])
	if m.pl.ground and presses.is_empty() and name_ != "land": print("   mode ", m.mode, " menu ", m.menu.screen, " intro ", m.intro, " curtain ", m.curtain, " after ", m.after.is_valid(), " he ", m.pl.p, " plan ", h.i, " t ", t)
	send(h.none()); for i in 6: await frame()
func got(k: String, w := "") -> int: return seen.filter(func(e): return e.type == k and (w == "" or str(e.get("why", e.get("id", e.get("k", "")))) == w)).size()
func blows() -> Array: return seen.filter(func(e): return e.type == "swing").map(func(e): return e.id)
func _initialize() -> void:
	var A := Array(OS.get_cmdline_user_args()); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; await process_frame; var P = m.prefs; P.off = true; P.lesson = true; P.ease = 1
	for g in ([false, true] if not (A.has("keys") or A.has("glass")) else [A.has("glass")]):
		glass = g; m.hud.touch = g; was = {}
		for q in plans(): if A.filter(func(a): return a not in ["keys", "glass"]).is_empty() or q in A:
			await play(q); check(q)
	print("press: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
func plans() -> Array: return ["kick", "cut", "miss", "ring", "land", "back", "after", "leave", "through", "off", "stop", "slam", "throw"]
func check(q: String) -> void:
	var pl = m.pl; var rope = m.w.stays.list[2]; var fit: bool = pl.hearts == pl.most and most <= 1
	if q in ["after", "through", "off"]: ok(high > HUD, "%s: his head stays under the bar at the top (%.2f of the picture)" % [q, high])
	match q:
		"kick": ok(blows() == ["flykick"] and got("pup_hit", "flykick") == 1 and not rope.cut and pl.ground and fit, "swing, let go, HIT: he is kicked, the rope is whole %s" % str([blows(), presses, why, most]))
		"cut": ok(blows() == ["snip"] and rope.cut and got("pup_hit") == 0 and pl.ground and fit, "the same with the stick up: the rope is cut, he is not touched %s" % str([blows(), presses, why, most]))
		"miss": ok(blows() == ["flykick"] and got("pup_hit") == 0 and not rope.cut and pl.ground and pl.hit_t < 0 and pl.p.x < -392.0 and fit, "the stick back: he takes it back and stands before the guard (%.1f) %s" % [pl.p.x, str([blows(), presses, why, most])])
		"ring": ok(got("pup_hit", "flykick") == 1 and got("catch") >= 2 and fit, "kick, then THREAD: the next ring %s" % str([blows(), got("catch"), presses, pl.hearts, most]))
		"land": ok(blows() == [] and pl.ground and pl.p.x > -402.0 and pl.p.x < rope.x and fit, "nothing pressed: he comes down on the floor (%.1f) %s" % [pl.p.x, str([presses, why])])
		"back": ok("upper" in blows() and got("recall") == 1 and got("pup_hit") >= 2 and got("hurl") == 0 and fit, "UP + HIT, THREAD short, HIT: he is back and is hit again %s" % str([blows(), presses, why, most]))
		"after": ok(blows().slice(1, 5) == ["upper", "air", "heel", "dive"] and got("chase") == 1 and got("pup_hit", "dive") == 1 and fit, "UP + HIT, JUMP, HIT, HIT, DOWN and forward + HIT: the whole string %s" % str([blows(), presses, why, most]))
		"leave": ok(blows().slice(1) == ["upper"] and got("bowl") == 1 and fit, "UP and forward + HIT, hands off: he flies into the other one %s" % str([blows(), presses, why, most]))
		"through": ok(got("pup_hit", "through") == 1 and "draw" in blows() and fit, "DASH in the air: through him, HIT: the thread %s" % str([blows(), presses, why, most]))
		"off": ok(got("pup_hit", "bounce") == 1 and got("meteor") == 1 and fit, "DOWN + HIT: off his back; held: down with all of it %s" % str([blows(), got("pup_hit", "bounce"), presses, why, most]))
		"stop": ok("upper" in blows() and got("dash") == 1 and pl.hit_t < 0 and fit, "DASH breaks it off %s" % str([blows(), presses, why, most]))
		"slam": ok(got("meteor") == 1 and got("pup_hit") == 0 and pl.ground and pl.hit_t < 0 and fit, "a slam on nothing: he gets up again %s" % str([blows(), presses, why, most]))
		"throw": ok(got("guard") == 1 and got("pup_hit", "toss") == 1 and got("bowl") == 1 and fit, "HIT as the blade comes, then the stick and HIT: thrown into the other one %s" % str([blows(), got("guard"), presses, why, most]))
