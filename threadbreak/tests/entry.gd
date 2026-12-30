extends SceneTree
# godot --headless --path . -s tests/entry.gd   : 16.0, THE FLYING KICK. Out of a swing, before he lands: the same way to the same rope three times (cut it, kick him, miss), where he comes down early, normal, late; one press is one blow, nothing left over after a restart
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b; var name_ := ""; var trace := []
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + name_ + ": " + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func way(ease := 1) -> void: w = World.new(); w.king = true; w.ease = ease; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.me = p; p.spawn(Vector2(-428, -36)); w.puppets.build(false); w.again(5); seen = []; trace = []
func run(s: float, o := {}, stop: Callable = Callable()) -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		trace.append(p.p); if stop.is_valid() and stop.call(): return true
	return not stop.is_valid()
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func swung(k := "") -> Array: return seen.filter(func(e): return e.type == "swing" and (k == "" or e.id == k)).map(func(e): return e.id)
func first(): var g = w.anchors.filter(func(a): return a.kind == "ring" and absf(a.p.x + 409.0) < 0.6); return g[0]
func rope(): return w.stays.list[2]
func guard(): var g = w.puppets.alive().filter(func(q): return q.p.x < rope().x and q.p.x > -403.0); return g[0] if g.size() > 0 else null
## from the ledge before it onto the ring, and off it when he is `at` rad past the lowest point
func swing(at := 0.8) -> void:
	p.spawn(Vector2(-417.2, -36.0)); p.safe = 0.0; run(0.05, {"x": 1.0}); run(0.12, {"x": 1.0, "jump": true, "jump_p": true}); run(0.05, {"x": 1.0, "jump": true, "thread": true, "thread_p": true})
	run(2.5, {"x": 1.0, "thread": true}, func(): return p.a and p.p.x > p.a.p.x and atan2(p.p.x - p.a.p.x, p.a.p.y - p.p.y) > at)
	run(T.DT * 1.5, {"x": 0.0}); seen.clear()
func down(x := 0.0) -> bool: return run(2.5, {"x": x}, func(): return p.ground)
func _init() -> void:
	name_ = "landing"
	for q in [["early", 0.35], ["normal", 0.75], ["late", 1.15]]:
		way(); swing(q[1]); var v0: Vector2 = p.v; var g0 = guard(); down(); ok(p.ground and p.p.x > -402.0 and p.p.x < rope().x - 1.0 and p.lift_t <= 0.0 and p.hearts == p.most, "%s (%.0f, %.0f m/s): he comes down at %.1f, on the floor, before the rope (%.1f)" % [q[0], v0.x, v0.y, p.p.x, rope().x])
	way(); ok(rope().x - guard_place()[1] > 3.0, "the guard cannot stand at the rope (%.1f m)" % (rope().x - guard_place()[1])); ok(guard_place()[0] - first().p.x > 9.0, "nor under the ring")

	name_ = "kick"; way(); swing(); run(0.06); var g = guard(); var hp0: float = g.hp if g else 0.0; ok(g != null and p.mind.now.get("say", "") == "KICK HIM", "in the air with him in front: the word is KICK HIM (%s)" % p.mind.now.get("say", "-")); seen.clear(); var v1: float = p.v.length()
	run(0.02, {"hit": true, "hit_p": true}); run(0.8, {}, func(): return got("pup_hit") > 0); var v2: Vector2 = p.v; ok(swung() == ["flykick"], "one press is one blow (%s)" % str(swung())); ok(got("pup_hit") == 1 and not rope().cut, "it meets him, and the rope stays whole")
	var e = seen.filter(func(z): return z.type == "pup_hit"); ok(e.size() > 0 and e[0].dmg > 24.0, "with the speed of the swing in it (%.0f of %.0f, came with %.0f m/s)" % [e[0].dmg if e.size() else 0.0, hp0, v1])
	var x0: float = g.p.x if g else 0.0; run(0.25); ok(g != null and g.p.x - x0 > 3.0, "he flies the way the foot went (%.1f m)" % (g.p.x - x0)); ok(v2.y > 9.0 and absf(v2.x) < 6.0, "left alone he springs up off him (%.1f, %.1f)" % [v2.x, v2.y]); down(); ok(p.hearts == p.most and p.p.x < rope().x, "and lands, unhurt, before the rope")
	way(); swing(); run(0.06); run(0.02, {"hit": true, "hit_p": true, "x": 1.0}); run(0.8, {"x": 1.0}, func(): return got("pup_hit") > 0); ok(got("pup_hit") == 1 and p.v.x > 8.0, "stick on: through him, he keeps running speed (%.1f)" % p.v.x); ok(not rope().cut, "and still the rope is whole")
	way(); swing(); run(0.06); run(0.02, {"hit": true, "hit_p": true}); run(0.8, {}, func(): return got("pup_hit") > 0); run(0.7, {"thread": true, "thread_p": true, "x": 1.0}, func(): return p.a != null); ok(p.a != null and p.a.kind == "ring", "or the next ring: THREAD out of it holds")

	name_ = "cut"; way(); swing(); run(0.06, {"y": 1.0}); g = guard(); hp0 = g.hp; ok(p.mind.now.get("say", "") == "CUT", "stick up on the same way: the word is CUT (%s)" % p.mind.now.get("say", "-")); seen.clear(); run(0.02, {"hit": true, "hit_p": true, "y": 1.0}); run(0.9, {}, func(): return got("stay") > 0)
	ok(rope().cut and swung() == ["snip"] and got("pup_hit") == 0, "the rope is cut, by one blow, nobody else was struck (%s)" % str(swung()))
	way(); w.puppets.groups.clear(); w.puppets.list.clear(); swing(1.0); run(1.2, {"x": 1.0}, func(): return p.mind.now.get("say", "") == "CUT"); var said: String = p.mind.now.get("say", ""); seen.clear(); run(0.02, {"hit": true, "hit_p": true, "x": 1.0}); run(0.6, {"x": 1.0}, func(): return got("stay") > 0); ok(said == "CUT" and rope().cut, "with nobody before it, it is the rope without the stick (%s)" % said)

	name_ = "miss"; way(); swing(); run(0.06); g = guard(); run(0.02, {"hit": true, "hit_p": true}); g.done = true; g.st = "gone"; w.puppets.list.erase(g); var t0: int = trace.size(); down(); var air_: float = (trace.size() - t0) * T.DT; ok(p.ground and p.p.x > -402.0 and p.hearts == p.most and air_ < 1.0, "nobody there any more: he comes down at %.1f after %.2f s" % [p.p.x, air_]); run(0.12); ok(p.hit_t < 0, "and is free again at once"); run(0.1, {"x": 1.0, "jump": true, "jump_p": true}); ok(not p.ground, "he can jump out of it"); ok(got("lift") == 0 and got("held") == 0, "the thread did not have to fetch him")
	way(); swing(); run(0.06); run(0.02, {"hit": true, "hit_p": true, "y": 0.0}); run(0.6, {"x": -1.0}, func(): return p.ground); ok(got("pup_hit") == 0 and p.p.x < guard_place()[0], "stick back: he takes it back and does not hit (%.1f)" % p.p.x)
	var a_: Array = []; for sy in [0.45, 0.0, -0.45]: way(); swing(); run(0.06); g = guard(); run(0.02, {"hit": true, "hit_p": true, "y": sy}); w.puppets.list.clear(); run(0.26, {"y": sy}); a_.append(p.p.y)
	ok(a_[0] > a_[1] + 0.3 and a_[1] > a_[2] + 0.3, "he steers it up and down (%.1f, %.1f, %.1f)" % a_)

	name_ = "one decision"; way(); swing(); run(0.06); var flips := 0; var was = p.mind.now.get("who"); for i in 40: run(T.DT); if p.mind.now.get("who") != was and p.mind.now.get("who") != null: flips += 1; was = p.mind.now.get("who")
	ok(flips <= 1, "one swing, at most one change of whom he means (%d)" % flips)
	way(); p.spawn(Vector2(-392.0, -38.6)); w.puppets.list.clear(); w.puppets.groups.clear(); p.p.x = rope().x - 1.6; p.safe = 9.0; g = w.puppets.put("sword", p.p.x + 1.6, -38.6, p.p.x, p.p.x + 4); g.t = -99.0; run(0.05); was = p.mind.now.get("who"); flips = 0
	for i in 60: g.p.x = rope().x + (0.25 if i % 2 else -0.75); run(T.DT); if p.mind.now.get("who") != was: flips += 1; was = p.mind.now.get("who")
	ok(flips <= 1, "two of them equally near: he stays with one (%d)" % flips); var q2 = w.puppets.put("sword", p.p.x - 1.9, -38.6, p.p.x - 9, p.p.x); q2.t = -99.0; run(0.05, {"x": -0.6}); ok(p.mind.now.get("who") == q2, "the stick the other way: the other one, at once"); q2.st = "gone"; w.puppets.list.erase(q2); run(0.05); ok(p.mind.now.get("who") != q2, "whoever is gone is not meant any more")

	name_ = "restart"; way(); swing(); run(0.06); p.tick(press({"hit": true, "hit_p": true}), T.DT); p.spawn(Vector2(-428, -36)); seen.clear(); w.events.clear(); run(0.4); ok(swung().is_empty(), "nothing left over after a restart (%s)" % str(swung()))
	way(); swing(); run(0.06); seen.clear(); for i in 1: run(0.02, {"hit": true, "hit_p": true})
	run(1.4, {"hit": false}); ok(swung().size() == 1, "nor a second blow from the same press (%s)" % str(swung()))

	name_ = "again"; way(); swing(); run(0.06); run(0.02, {"hit": true, "hit_p": true}); down(); w.stays.cut(rope(), -37.0, "test", false); var bell = w.props.things.filter(func(z): return z.kind == "bell" and z.p.x < -399.0); ok(bell.size() == 1, "a bell stands at the edge of the landing")
	if bell.size() == 1:
		p.spawn(Vector2(bell[0].p.x + 1.5, -38.6)); p.face = -1.0; run(0.1); ok(p.mind.now.get("say", "") == "AGAIN", "HIT there means AGAIN (%s)" % p.mind.now.get("say", "-")); run(0.02, {"hit": true, "hit_p": true}); run(0.9); ok(p.p.x < -414.0 and not rope().cut, "he stands before the ring once more, the rope hangs there (%.1f)" % p.p.x); run(0.3); ok(p.hit_t < 0 and p.id == "", "with empty hands")
		run(0.05, {"x": 1.0}); p.p.x = -409.0; p.p.y = -30.0; run(0.1); ok(guard() != null, "and the guard is back")
	print("%d checks, %d FAIL" % [n, fails]); quit(1 if fails else 0)
func guard_place() -> Array:
	for q in w.puppets.groups: if q.q[0] > -403.0 and q.q[1] < rope().x: return [q.q[0], q.q[1]]
	return [0.0, 0.0]
