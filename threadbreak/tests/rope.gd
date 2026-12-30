extends SceneTree
# godot --headless --path . -s tests/rope.gd   : 14.0, the rope is the weapon (sim/rope.gd): his strings hold him, the wrecking ball, the bungee, the hooked kick, strung up, the torn shield, the acrobat, a ring over every fight
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b; var name_ := ""
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + name_ + ": " + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func way(at := Vector2(-590, -36), ease := 1) -> void:
	w = World.new(); w.king = true; w.ease = ease; w.off["plays"] = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at); p.safe = 0.0; seen = []; w.puppets.groups.clear(); w.puppets.list.clear(); for a in w.anchors: if a.kind == "ring": a.on = false
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func swung(k: String) -> int: return seen.filter(func(e): return e.type == "swing" and e.id == k).size()
func one(kind := "sword", dx := 4.0, high := 0.0) -> Object: var q = w.puppets.put(kind, p.p.x + dx, p.p.y - T.HY, p.p.x - 30, p.p.x + 30, high); q.t = -99.0; return q
func hit(o := {}, s := 0.3) -> void: o = o.duplicate(); o.hit_p = true; o.hit = true; run(0.05, o); o.erase("hit_p"); o.hit = false; run(s, o)
func soften(q) -> void:
	for i in 14:
		if q.ripe > 0.0: return
		q.p.x = p.p.x + 1.8; if q.st == "wait": q.t = -99.0
		hit({}, 0.2)
## over the floor on a ring, d m to its side
func swing_from(dx := -6.0, high := 9.0) -> Object: var a = w.anchor(p.p.x - dx, p.p.y - T.HY + high); p.p.y += 5.0; p.ground = false; run(0.03, {"thread": true, "thread_p": true}); return a
func _init() -> void:
	name_ = "strings"; way(); var q = one("sword", 1.8); soften(q); ok(q.up() and q.ripe > 0.0 and got("pup_ripe") == 1, "blows from the floor bring him to his knees and no further")
	var h: float = q.ripe; for i in 6: q.p.x = p.p.x + 1.8; hit({}, 0.12)
	ok(q.up() and got("pup_ripe") == 1 and q.ripe < h, "more of the same does not end him and does not hold him longer (%.1f of %.1f s)" % [q.ripe, h]); p.p.x -= 12; run(2.6); ok(q.up() and q.ripe <= 0 and got("pup_back") == 1 and q.hp > 10, "nobody ends it: his strings pull him up again (%.0f)" % q.hp)
	way(); q = one("sword", 1.8); soften(q); run(0.4); q.p.x = p.p.x + 2.0; run(0.05, {"thread": true, "thread_p": true}); run(0.7); ok(not q.up() or q.done, "THREAD, let go: that is the end of him"); ok(got("snare") == 1 and got("hurl") == 1, "and it was the thread")
	way(); q = one("sword", 1.8); soften(q); run(0.45); q.p.x = p.p.x; p.p.y += 5; p.ground = false; p.v = Vector2(0, -2); p._begin("meteor", Vector2(0, -1)); run(0.7); ok(not q.up(), "a stone from above ends him too")
	way(); q = one("hang", 2.0, 1.0); q.hp = 5; w.puppets.struck(q, {"id": "lash", "dmg": 9.0, "stg": 1.0, "heavy": false, "stop": 0.0, "react": "push"}, Vector2(1, 0), q.p, "body"); ok(not q.up(), "who only hangs there falls as before")
	way(); w.off["hold"] = true; q = one("sword", 1.8); for i in 9: if q.up(): q.p.x = p.p.x + 1.8; hit({}, 0.2)
	ok(not q.up(), "switched off: as it was in 13.0")

	way(); q = one("sword", 0.5); p.p.y += 2.6; p.ground = false; w.puppets.struck(q, {"id": "air", "dmg": 12.0, "stg": 1.0, "heavy": false, "stop": 0.0, "react": "juggle"}, Vector2(0.2, -1), q.p, "rope"); run(0.3); ok(q.up() and q.st == "ripe" and q.ripe > 3.0, "his string cut from above: down at once, and longer, but the thread must still end him (%s %.1f)" % [q.st, q.ripe])
	way(); q = one("sword", 1.8); q.hp = 5; w.puppets.struck(q, {"id": "axe", "dmg": 20.0, "stg": 1.0, "heavy": true, "stop": 0.0, "react": "spike"}, Vector2(0.2, -1), q.p, "body"); run(1.2); ok(q.up(), "three blows in the air do not end him either")
	way(); q = one("sword", 2.5); soften(q); p.p.x -= 14.0; run(2.9, {}, "pup_back"); p.p.x = q.p.x - 2.2; seen = []; p.safe = 0.0
	for i in 9: run(0.14, {"hit_p": true}); if p.hearts < p.most: break
	run(0.5); ok(got("pup_go") >= 1 and (p.hearts < p.most or got("guard") > 0), "who was pulled up again strikes through the blows")

	name_ = "ball"; way(); q = one("sword", 8.0); var r = one("sword", 12.5); r.hp = 30; var a = swing_from(-6.0); p.v = Vector2(16, -3); run(0.9, {"thread": true, "x": 1.0, "hit_p": true}, "ball"); ok(p.wv.rope.ball == q and q.st == "snared", "HIT on the thread at somebody ahead: he takes him with his legs")
	var close := true; for i in 20: run(0.02, {"thread": true, "x": 1.0}); if p.wv.rope.ball: close = close and q.p.distance_to(p.p) < 2.4
	ok(close and p.a == a, "and swings on with him under his feet"); run(0.5, {"thread": true, "x": 1.0}); ok(got("ball_hit") >= 1 and r.v != Vector2.ZERO or not r.up(), "who stands in the way is swept off")
	way(); q = one("sword", 8.0); a = swing_from(-6.0); p.v = Vector2(16, -3); run(0.9, {"thread": true, "x": 1.0, "hit_p": true}, "ball"); run(0.15, {"thread": true, "x": 1.0}); run(0.03, {"thread": true, "x": 1.0, "hit_p": true}); ok(p.wv.rope.ball == null and q.st == "hurl" and q.v.length() > 18 and p.a == a, "HIT again: thrown, and he stays on his thread (%.0f m/s)" % q.v.length())
	way(); q = one("sword", 8.0); a = swing_from(-6.0); p.v = Vector2(16, -3); run(0.9, {"thread": true, "x": 1.0, "hit_p": true}, "ball"); run(0.15, {"thread": true, "x": 1.0}); run(0.03, {"x": 1.0}); ok(p.wv.rope.ball == null and q.st == "hurl" and p.a == null, "let go of the thread: he flies, and the other one before him")
	way(); q = one("sword", 8.0); a = swing_from(-6.0); p.v = Vector2(16, -3); run(0.9, {"thread": true, "x": 1.0, "hit_p": true}, "ball"); p.hurt(p.p + Vector2(1, 0), "slam"); run(0.02); ok(p.wv.rope.ball == null and q.st != "snared", "hurt: he loses him")

	name_ = "bungee"; way(); q = one("sword", 1.0); r = one("sword", -1.6); q.hp = 200; r.hp = 200; a = swing_from(0.0); p.v = Vector2.ZERO; run(0.25, {"thread": true}); var y: float = p.p.y; run(0.03, {"thread": true, "y": -1.0, "hit_p": true}); ok(swung("bungee") == 1, "DOWN + HIT on a ring"); run(0.8, {"thread": true}, "bungee"); ok(got("bungee") == 1 and q.st == "air" and r.st == "air", "down on the thread, and everybody round the place goes up"); run(0.55, {"thread": true}); ok(p.a == a and p.p.y > y - 1.6, "and the thread takes him up again (%.1f of %.1f m)" % [p.p.y, y])
	way(); a = swing_from(0.0); run(0.2, {"thread": true}); run(0.03, {"thread": true, "y": -1.0, "hit_p": true}); run(0.05, {}); run(0.6); ok(p.ground and p.a == null and not p.wv.rope.dive, "thread let go on the way down: he simply lands")
	way(Vector2(-590, -36)); a = swing_from(0.0, 26.0); a.p.y = p.p.y + 6; p.p.y += 14; a.p.y += 14; run(0.03, {"thread": true, "y": -1.0, "hit_p": true}); ok(swung("bungee") == 0, "no floor within reach: it stays the blade")

	name_ = "hook"; way(); q = one("sword", 8.0); r = one("sword", 16.0); q.hp = 200; r.hp = 200; p.p.y += 3.0; p.ground = false; p.v = Vector2(4, 6); run(0.03, {"x": 1.0, "hit_p": true}); ok(swung("hook") == 1, "HIT in the air, somebody 8 m ahead: the thread is out"); run(0.5, {"x": 1.0}, "hooked"); ok(q.hp < 200 and p.v.y > 8, "feet first, and he bounces off (%.0f m/s up)" % p.v.y)
	run(0.16, {"x": 1.0}); run(0.03, {"x": 1.0, "hit_p": true}); run(0.5, {"x": 1.0}, "hooked"); ok(got("hooked") == 2 and r.hp < 200, "and on to the next one without touching the floor"); run(0.2, {"x": -1.0}); run(0.03, {"x": -1.0, "hit_p": true}); ok(swung("hook") == 2, "nobody is hooked twice in one flight")
	way(); q = one("sword", 8.0); q.hp = 1; q.ripe = 2.0; p.p.y += 3.0; p.ground = false; run(0.03, {"x": 1.0, "hit_p": true}); run(0.5, {"x": 1.0}, "hooked"); run(0.02); ok(not q.up(), "who hangs limp in his strings is ended by it")
	way(); q = one("sword", 8.0); p.p.y += 3.0; p.ground = false; run(0.03, {"x": -1.0, "hit_p": true}); ok(swung("hook") == 0 and swung("air") == 1, "pointed the other way: it is a blow into the air")
	way(); q = one("sword", 1.8); p.p.y += 1.0; p.ground = false; run(0.03, {"hit_p": true}); ok(swung("air") == 1, "somebody at arm's length: the blade")

	name_ = "strung"; way(); q = one("sword", 2.0); a = w.anchor(p.p.x + 2.0, p.p.y + 7.5); run(0.03, {"thread": true, "thread_p": true, "x": 1.0}); run(0.4, {"thread": true, "x": 1.0}); run(0.05, {"thread": true, "y": 1.0}); run(0.03, {"y": 1.0}); run(0.4); ok(got("strung") == 1 and q.st == "strung" and absf(q.p.x - a.p.x) < 0.6 and q.p.y < a.p.y, "UP and let go, a ring above: he hangs from it"); ok(got("pup_down") == 1, "he counts as beaten")
	r = one("sword", a.p.x - p.p.x + 3.0); r.hp = 30; r.p.y = q.p.y - 0.4; r.st = "work"; for i in 3: w.puppets.struck(q, {"id": "air", "dmg": 9.0, "stg": 1.0, "heavy": false, "stop": 0.0, "react": "push"}, Vector2(1, 0), q.p, "body")
	run(0.6); ok(r.hp < 30 or not r.up(), "struck, he swings into the others"); run(9.0); ok(not q in w.puppets.list, "after a while the string gives")
	way(); q = one("sword", 2.0); run(0.03, {"thread": true, "thread_p": true, "x": 1.0}); run(0.4, {"thread": true, "x": 1.0}); run(0.03, {"y": 1.0}); run(0.1); ok(got("strung") == 0 and got("hurl") == 1, "no ring above: thrown as before")

	name_ = "shield"; way(); q = one("shield", 3.0); q.face = -1.0; run(0.03, {"thread": true, "thread_p": true, "x": 1.0}); ok(got("torn") == 1 and q.bare and q.kind == "sword" and p.wv.q and p.wv.q.kind == "disc", "THREAD from the front tears it out of his hands")
	r = one("sword", 9.0); r.hp = 60; q.p.x = p.p.x + 6.0; q.hp = 60; run(0.35, {"thread": true, "x": 1.0}); run(0.03, {"x": 1.0}); run(0.6); ok(q.hp < 60 and (r.hp < 60 or not r.up()), "thrown it goes through both of them"); run(2.5); ok(not w.puppets.list.any(func(z): return z.kind == "disc"), "and then it is gone")
	way(); q = one("shield", 3.0); q.face = -1.0; q.p.x = p.p.x + 1.9; for i in 5: hit({}, 0.2); q.p.x = p.p.x + 1.9; q.st = "wait"; q.t = -99.0
	ok(q.hp >= w.puppets.life("shield"), "the blade alone does nothing to it")

	name_ = "acrobat"; way(); q = one("acro", 5.0, 7.0); ok(q.ring != null and q.p.y - q.y > 4.5, "he sits high up on a trapeze, and it can be caught"); q.t = 1.0; run(4.5); ok(got("club_go") >= 1 and got("pup_tell") >= 1, "he throws, and says so before"); ok(p.hearts < p.most or got("club_stuck") > 0, "a club flies at where the hero was")
	way(); q = one("acro", 5.0, 7.0); q.t = 1.0; p.numb = true; run(8.0, {}, "club_go"); var c = w.puppets.clubs[0]; p.parry_t = 0.13; c.p = p.p + c.v.normalized() * -0.4; run(0.05); ok(c.ours, "met with the blade it flies back"); run(1.2); ok(not q.up(), "and brings him down")
	way(); q = one("acro", 6.0, 7.0); p.p.y += 2.5; p.ground = false; p.v = Vector2(2, 6); run(0.03, {"x": 1.0, "hit_p": true}); run(0.7, {"x": 1.0}, "hooked"); run(0.02); ok(not q.up(), "the hooked kick brings him down")
	way(); for i in 6: hit({}, 0.1)
	q = one("acro", 1.0, 7.0); for i in 6: hit({}, 0.2)
	ok(q.up(), "from the floor nobody reaches him")

	name_ = "retry"; w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(7)
	var near: Array = w.puppets.groups.filter(func(g): return g.q[0] < -250.0 and g.q[1] > -290.0); ok(near.size() == 1 and not near[0].done, "his small ones wait before BIG JAW"); w.strong.wake(0); w.again(7)
	ok(near[0].done, "who falls against BIG JAW meets him again and not the small ones"); w.again(0); ok(not near[0].done, "a new way has them all again")

	name_ = "king"; w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(w.hall()); p.spawn(w.checks[w.hall()] + Vector2(12, 0)); b.wake(); p.numb = true; run(b.n("roar") + 0.05); seen = []
	var li = b.limbs[0]; var bl := func(id: String) -> Dictionary: return {"id": id, "dmg": 60.0, "stg": 0.0, "most": 90.0, "heavy": false, "power": 0.0, "dive": 0.0, "fresh": false, "fast": false, "stop": 0.0, "react": ""}
	b.grade = 1; for i in 30: b.struck("rope0", bl.call("lash"), Vector2(1, 0), li.p)
	ok(not li.cut and li.hp > 0.0 and got("frayed") + w.events.filter(func(e): return e.type == "frayed").size() == 1, "the blade frays his rope down to the last thread and no further"); b.struck("rope0", bl.call("orbit"), Vector2(1, 0), li.p); ok(li.cut, "a blow from the swing cuts it")
	li = b.limbs[1]; for i in 30: b.struck("rope1", bl.call("lash"), Vector2(1, 0), li.p)
	b.bowled(li, li.p, Vector2(1, 0)); ok(li.cut, "one of his own thrown at him as well")
	b.grade = 0; li = b.limbs[2]; for i in 60: b.struck("rope2", bl.call("lash"), Vector2(1, 0), li.p)
	ok(li.cut, "on calm a stubborn blade gets through in the end: nobody is stuck")

	name_ = "rings"; w = World.new(); w.king = true; w.build(); var bare := []
	for g in w.puppets.groups + w.strong.PLACE.map(func(z): return {"q": [z.x0, z.x1, z.y, [["strong", 0]]]}):
		var o: Array = g.q; if o[3][0][0] in ["hang", "hand"]: continue
		if not w.anchors.any(func(z): return z.on and z.kind == "ring" and z.p.x > o[0] and z.p.x < o[1] and z.p.y - o[2] > 6.0 and z.p.y - o[2] < 11.0): bare.append(o[0])
	ok(bare.is_empty(), "a ring over every place where one fights (without: %s)" % str(bare))
	print("%d checks, %d failed" % [n, fails]); quit(int(fails > 0))
