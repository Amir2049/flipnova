extends SceneTree
# godot --headless --path . -s tests/props.gd   : 15.0, things other than the thread (sim/props.gd): ball, pins, kegs, crates, waves, ship, wind, fan, cannon
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b; var g; var name_ := ""; const Y := -36.0
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + name_ + ": " + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
## a flat empty floor of 60 m on the king's way, nothing on it but what the test puts there
func way(at := Vector2(-630, Y)) -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); g = w.props; g.bare(); w.puppets.groups.clear(); w.puppets.list.clear(); w.stays.list.clear(); w.strong.done = [true, true]
	for a in w.anchors: a.on = false
	for s in w.solids: if s.r.end.x > -660 and s.r.position.x < -500: s.on = false
	w.box(-657, -560, -48, Y); p.spawn(at); p.safe = 0.0; seen = []
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hit(o := {}, s := 0.3) -> void: o = o.duplicate(); o.hit_p = true; o.hit = true; run(0.05, o); o.erase("hit_p"); o.hit = false; run(s, o)
func man(dx: float, kind := "sword") -> Object: var q = w.puppets.put(kind, p.p.x + dx, Y, p.p.x - 25, p.p.x + 45); q.t = -99.0; return q
func _init() -> void:
	name_ = "ball"; way(); var z = g.ball(-628.0, Y); run(0.3); ok(z.st == "rest" and absf(z.p.y - Y - z.r) < 0.05, "lies on the floor"); hit({"x": 1.0}, 0.3); ok(z.v.x > 15.0 and got("kick") == 1, "HIT sends it (%.0f m/s)" % z.v.x)
	way(); z = g.ball(-628.0, Y); var q = man(12.0); var r = man(16.0); run(0.1); hit({}, 1.4); ok(not q.up() and not r.up() and got("bowl") >= 2, "it bowls two soldiers over, one after the other, for good")
	way(); z = g.ball(-628.0, Y); var c = g.crates(-618.0, -616.4, Y, 5.0); run(0.1); hit({}, 1.0); ok(not c.on and got("crates") == 1, "it opens a wall of crates")
	way(); z = g.ball(-628.0, Y); w.box(-618, -616, Y, Y + 8); hit({}, 0.8); ok(z.v.x < 0.0, "a real wall sends it back"); run(3.0); ok(p.hearts == p.most, "his own ball does not hurt him")
	way(); z = g.ball(-628.0, Y); run(0.5, {"x": 1.0}); ok(p.p.x > -627.0 and z.p.x > p.p.x and got("kick") == 0, "running against it he pushes it along, it does not stop him")
	way(); z = g.ball(-620.0, Y); z.ours = false; z.st = "roll"; z.v = Vector2(-10, 0); run(1.2, {}, "hurt"); ok(got("hurt") == 1, "one that rolls at him hurts")
	way(); z = g.ball(-620.0, Y); z.ours = false; z.st = "roll"; z.v = Vector2(-10, 0); while z.p.x > p.p.x + 2.8: run(T.DT)
	hit({}, 0.3); ok(z.ours and z.v.x > 12.0 and got("hurt") == 0, "HIT turns it round and makes it his")
	way(); z = g.ball(-630.0, Y); p.p.y += 5.0; p.ground = false; run(0.7, {}, "ball_up"); ok(got("ball_up") == 1 and p.v.y > 14.0, "who comes down on it goes up again (%.0f)" % p.v.y)
	way(); z = g.ball(-628.0, Y); hit({}, 0.2); z.p = Vector2(-556, -50); run(g.N.again + 1.5); ok(z.st == "rest" and absf(z.p.x + 628.0) < 0.6, "rolled off the stage: another one is let down where it lay")

	name_ = "pins"; way(); z = g.ball(-628.0, Y); g.pins_at(-618.0, Y, 10); run(0.1); hit({}, 1.2); ok(got("strike") == 1 and got("pin") == 10, "one ball, ten pins: STRIKE (%d)" % got("pin"))
	way(); g.pins_at(-628.6, Y, 3); run(0.05); hit({}, 0.4); ok(got("pin") >= 1 and got("strike") == 0, "his blade knocks them over too, that is no strike"); ok(p.hearts == p.most, "wood hurts nobody")

	name_ = "keg"; way(); z = g.keg(-628.4, Y); q = man(10.0); r = man(12.0); run(0.1); hit({}, 1.2); ok(got("boom") == 1 and not q.up() and not r.up(), "HIT: it flies and bursts among them"); ok(p.hearts == p.most, "not him")
	way(); z = g.keg(-628.4, Y); c = g.crates(-620.0, -618.4, Y, 4.0); q = man(12.8); run(0.1); hit({}, 1.0); ok(not c.on and not q.up(), "it opens crates, and who stands behind them flies")
	way(); z = g.keg(-628.4, Y); run(0.1); q = man(3.5); hit({}, 0.6); ok(got("boom") == 1 and p.hearts == p.most and seen.any(func(e): return e.type == "blown"), "burst beside him: it throws him up, no heart")
	way(); z = g.lob(Vector2(-615, Y + 9), Vector2(-629, Y)); run(3.4, {}, "boom"); ok(got("boom") == 1 and got("hurt") == 1, "one of theirs, the fuse burnt down beside him: hurt")
	way(); z = g.lob(Vector2(-615, Y + 9), Vector2(-628.4, Y)); run(3.0, {}, "keg_down"); run(0.1); q = man(9.0); hit({}, 0.8); ok(got("boom") == 1 and got("hurt") == 0 and not q.up(), "hit in time it is his")

	way(); z = g.keg(-618.0, Y); q = man(3.0); q.hp = 200; w.puppets.throw_(q, Vector2(22, 4), "hurl"); run(0.8); ok(got("boom") == 1, "a soldier thrown at one sets it off")
	way(); z = g.keg(-628.4, Y); p.p.y += 6.0; p.ground = false; var a0 = w.anchor(-627.0, Y + 13.0); run(0.03, {"thread": true, "thread_p": true}); run(0.6, {"thread": true, "x": 1.0}); run(0.6, {"thread": true, "hit_p": true, "x": -1.0}); ok(a0 != null and not p.dead, "the thread and the things get on together")
	name_ = "wave"; way(); var s = g.wave(-600.0, Y + 3.0, 5.0, Vector2(4.0, 0.0), 2.0, 0.0); p.p = Vector2(s.r.get_center().x, s.r.end.y + T.HY + 0.1); run(0.2); var off: float = p.p.x - s.r.position.x; var x0: float = p.p.x; run(1.0); ok(p.ground and absf(p.p.x - s.r.position.x - off) < 0.2 and absf(p.p.x - x0) > 1.0, "it carries him")
	name_ = "ship"; way(); s = g.ship(-600.0, -584.0, Y + 4.0, 30.0); run(0.5); var at: float = s.s.r.position.x; ok(absf(at + 600.0) < 0.1, "it lies there until he comes"); p.p = Vector2(-592, s.s.r.end.y + T.HY + 0.05); run(0.3); q = w.puppets.put("sword", -588.0, s.s.r.end.y, -599.0, -585.0); q.t = -99.0; g.aboard(q); x0 = q.p.x; run(2.0); ok(p.ground and s.s.r.position.x > at + 3.0, "he stands on it: it sails (%.1f m)" % (s.s.r.position.x - at)); ok(q.p.x > x0 + 3.0 and absf(q.p.y - s.s.r.end.y - q.half.y) < 0.2, "those on deck go along")
	run(14.0, {}, "aground"); ok(got("aground") == 1, "it runs aground"); run(0.2); ok(p.flung > 0.0 and p.v.x > 3.0, "and throws him off over the bow")
	way(); s = g.ship(-600.0, -584.0, Y + 4.0, 30.0); p.p = Vector2(-592, s.s.r.end.y + T.HY + 0.05); run(2.0); p.p = Vector2(-640, Y + T.HY); run(4.0); ok(absf(s.s.r.position.x + 600.0) < 0.1, "left behind it comes back")

	name_ = "wind"; way(); g.wind(-633.0, -627.0, Y, Y + 14.0); p.p.y += 3.0; p.ground = false; run(0.05); run(0.9, {"jump": true, "jump_p": true}); ok(p.p.y > Y + 7.0, "scarf open over a fan: up (%.1f m)" % (p.p.y - Y)); run(3.0, {"jump": true}); ok(p.p.y < Y + 17.0, "and no higher than the wind reaches")
	way(); g.wind(-633.0, -627.0, Y, Y + 14.0); p.p.y += 8.0; p.ground = false; run(0.5); var slow: float = p.v.y; way(); p.p.y += 8.0; p.ground = false; run(0.5); ok(slow > p.v.y + 3.0 and slow < 0.0, "without the scarf he only falls slower (%.0f against %.0f)" % [slow, p.v.y])
	way(); var u = g.wind(-633.0, -627.0, Y, Y + 14.0, 3.0, 0.0); var on := 0; for i in 60: run(0.05); on += int(u.k > 0.5)
	ok(on > 20 and on < 50, "one that breathes is there and gone (%d of 60)" % on)
	name_ = "fan"; way(); var f = g.fan(-628.4, Y, 1.0, 16.0); q = man(8.0); r = man(12.0); run(0.1); hit({}, 0.7); ok(got("gust") == 1 and q.v.x > 5.0 or not q.up(), "HIT: the gust takes them off their feet"); ok(absf(q.p.x - (-630.0 + 8.0)) > 5.0 or not q.up(), "a long way"); f.t = 9.0; hit({}, 0.2); ok(got("gust") >= 1, "it can be used again")

	name_ = "cannon"; way(); c = g.cannon(-627.0, Y, {}); run(1.0, {"x": 1.0}); ok(g.inside == null and p.p.x > -624, "who runs past it runs past it"); way(); c = g.cannon(-628.0, Y, {"to": Vector2(-590.0, Y), "high": 11.0}); run(0.8, {"x": 1.0, "jump": true, "jump_p": true}, "load"); ok(g.inside == c and got("load") == 1, "he jumps into it and is inside"); run(0.2, {"x": 1.0}); ok(g.inside == c, "running on does not take him out"); run(0.3); ok(p.p.distance_to(c.mouth()) < 0.6, "there he stays"); run(0.05, {"hit_p": true}); ok(got("fire") == 1 and p.v.length() > 20.0, "HIT: out he goes"); run(3.0, {"x": 1.0}, "land"); ok(absf(p.p.x + 590.0) < 2.5, "and lands where it was aimed (%.1f)" % p.p.x)
	way(); c = g.cannon(-628.0, Y, {"to": Vector2(-590.0, Y), "high": 3.0}); s = g.crates(-612.0, -610.4, Y, 9.0); q = man(25.4); run(0.8, {"x": 1.0, "jump": true, "jump_p": true}, "load"); run(0.05, {"hit_p": true}); run(1.6); ok(not s.on, "shot, he goes through crates"); ok(not q.up() or q.st == "hurl", "and through soldiers"); ok(p.hearts == p.most, "unhurt")
	way(); c = g.cannon(-628.0, Y, {"from": 20.0, "till": 70.0}); run(0.8, {"x": 1.0, "jump": true, "jump_p": true}, "load"); var lo := 99.0; var hi := 0.0; for i in 40: run(0.05); lo = minf(lo, c.a); hi = maxf(hi, c.a)
	ok(hi - lo > 30.0, "one without a target swings (%.0f to %.0f)" % [lo, hi]); run(6.0, {}, "fire"); ok(got("fire") == 1, "nobody stays inside for ever")
	way(); c = g.cannon(-622.0, Y, {"from": 25.0, "till": 25.0}); q = man(3.0); w.puppets.throw_(q, (c.mouth() - q.p).normalized() * 14.0, "hurl"); run(0.8); ok(got("man_shot") == 1, "a soldier thrown into it is shot")
	name_ = "end"; way(); z = g.keg(-628.4, Y); run(0.1); hit({}, 0.8); w.again(0); ok(z.st == "rest", "another try: everything stands where it stood")
	print("props: %d checks, %d FAIL" % [n, fails]); quit(int(fails > 0))
