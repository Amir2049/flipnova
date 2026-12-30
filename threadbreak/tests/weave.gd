extends SceneTree
# godot --headless --path . -s tests/weave.gd   : the ways of hitting that came with 4.0 (sim/weave.gd), and what they do to the small ones
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b; var name_ := ""
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + name_ + ": " + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func way(at := Vector2(-530, -36), ease := 1) -> void:
	w = World.new(); w.king = true; w.ease = ease; w.off["plays"] = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at); p.safe = 0.0; seen = []; w.puppets.groups.clear(); w.puppets.list.clear(); for a in w.anchors: if w.puppets.OVER.any(func(o): return absf(o[0] - a.p.x) < 0.1): a.on = false      # the rings of 14.0: tests/rope.gd
func hall() -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(w.hall()); p.spawn(w.checks[w.hall()] + Vector2(12, 0)); b.wake(); run(b.n("roar") + 0.05); p.safe = 0.0; seen = []
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func swung(k: String) -> int: return seen.filter(func(e): return e.type == "swing" and e.id == k).size()
func one(kind := "sword", dx := 4.0, still := true) -> Object: var q = w.puppets.put(kind, p.p.x + dx, p.p.y - T.HY, p.p.x - 30, p.p.x + 30); q.t = -99.0 if still else 1.0; return q
func hit(o := {}, s := 0.4) -> void: o = o.duplicate(); o.hit_p = true; run(s, o)
func hold(o := {}, s := 0.62) -> void: o = o.duplicate(); o.hit_p = true; o.hit = true; run(s, o); run(0.02, o.merged({"hit": false, "hit_p": false}, true))
func up_(dy := 4.0) -> void: p.p.y += dy; p.ground = false; p.v = Vector2(0, 3)
func _init() -> void:
	name_ = "chain"; way(); var q = one("sword", 1.8); q.hp = 200.0
	for i in 4: hit({}, 0.26); q.p.x = p.p.x + 1.8; q.st = "wait"; q.t = -99
	ok(swung("lash") == 1 and swung("twin") == 1 and swung("cross") == 1 and swung("hammer") == 1, "four blows, the fourth is the hammer")
	run(0.3); hit({}, 0.3); ok(swung("lash") == 2, "then it begins again")
	way(); q = one("sword", 2.0); q.hp = 99; var r = one("sword", 2.7); r.hp = 99; p._begin("hammer", Vector2(1, 0)); run(0.30); ok(q.st == "air" and r.st == "air", "the hammer throws up all who stand near (%s %s)" % [q.st, r.st])
	name_ = "drive"; way(); q = one("sword", 5.0); run(0.12, {"x": 1.0}); hit({"x": 1.0}, 0.10); ok(swung("drive") == 1, "HIT while running at somebody is a flying kick"); run(0.25, {"x": 1.0}); ok(q.hp < w.puppets.life("sword") and q.v.x > 8 or q.st in ["down", "fly", "gone"], "and he flies away (%s)" % q.st)
	way(); hit({"x": 1.0}); ok(swung("drive") == 0 and swung("lash") == 1, "with nobody there it is a lash")
	name_ = "sweep"; way(); q = one("sword", 1.8); hit({"y": -1.0}, 0.16); ok(swung("trip") == 1 and q.st == "air" and q.v.y > 2, "DOWN + HIT takes his legs away"); run(0.8); ok(q.st in ["down", "wait"], "he falls and lies there (%s)" % q.st)
	way(); q = one("shield", 1.7); q.face = -1.0; hit({"y": -1.0}, 0.2); ok(q.st == "open", "under a shield too")
	name_ = "air"; way(); q = one("sword", 1.4); q.hp = 200; q.st = "air"; q.v = Vector2(0, 10); q.p.y += 3; up_(3.0)
	for i in 3: hit({}, 0.20); if i < 2: ok(q.st == "air" and q.p.y > p.p.y - 3.0, "blow %d in the air keeps him up" % (i + 1))
	ok(swung("air") == 1 and swung("heel") == 1 and swung("axe") == 1, "three different ones"); ok(q.st in ["hurl", "down"] and (q.v.y < -10 or q.p.y < -34.5), "the third drives him into the floor (%s %.0f)" % [q.st, q.v.y])
	name_ = "swing"; way(Vector2(-534, -36)); var a = w.anchors.filter(func(z): return z.on and z.kind != "relay" and z.p.x > -530 and z.p.x < -490)[0]; w.puppets.list.clear(); p.p = a.p + Vector2(-5, -2); p.ground = false; p._catch(a); run(0.25, {"thread": true, "x": 1.0}); var v0: float = p.v.length()
	q = w.puppets.put("sword", p.p.x + signf(p.v.x) * 2.6 + p.v.x * 0.05, p.p.y - 1.6 + p.v.y * 0.1, p.p.x - 30, p.p.x + 30); q.t = -99; hit({"thread": true, "x": 0.0}, 0.3); ok(swung("swingkick") == 1, "HIT on the thread with somebody ahead kicks (%.0f m/s)" % v0); ok(p.wv.rope.ball == q and p.a != null, "it lands: he takes him along and the swing goes on (%s)" % q.st)
	name_ = "reel out"; way(); q = one("sword", 5.6); q.hp = 200; hold(); run(0.6); ok(swung("yoyo") == 1 and got("pup_hit") == 2, "HIT held reaches 6 m and hits twice (%d)" % got("pup_hit"))
	way(); q = one("shield", 4.0); q.face = -1.0; hold({}, 0.3); run(0.6); ok(q.hp < w.puppets.life("shield"), "past a shield on the way back")
	name_ = "world"; way(); q = one("sword", 2.6); r = one("sword", -2.6); hold({"y": 1.0}); run(0.6); ok(swung("world") == 1 and q.hp < w.puppets.life("sword") and r.hp < w.puppets.life("sword"), "HIT held + UP hits both sides")
	name_ = "meteor"; way(); q = one("sword", 1.8); up_(6.0); r = one("sword", -2.0); r.p.y = q.p.y; r.y = q.y; p.v = Vector2(0, 14); hold({"y": -1.0}, 0.3); ok(swung("meteor") == 1, "HIT held + DOWN in the air"); run(1.2); ok(got("meteor") == 1 and q.hp < w.puppets.life("sword") and r.hp < w.puppets.life("sword") and p.ground, "he comes down and all around feel it")
	way(); q = one("sword", 0.3); q.hp = 200; r = one("sword", 2.0); r.hp = 200; up_(4.0); hold({"y": -1.0}, 0.3); run(1.0); ok(got("meteor") == 1 and r.hp < 200 and p.ground, "through one who stands below, down to the floor (%d)" % got("meteor"))
	name_ = "snare"; way(); q = one("sword", 3.0); run(0.12, {"thread": true, "thread_p": true}); ok(got("snare") == 1 and p.wv.q == q and p.a == null, "THREAD at somebody near takes him")
	run(0.6, {"thread": true}); r = one("sword", 2.6); r.hp = 99; run(0.5, {"thread": true}); ok(r.hp < 99, "whirled round he hits the others"); run(0.1, {"x": 1.0}); ok(got("hurl") == 1 and p.wv.q == null and q.v.x > 10, "let go: he flies where the stick points"); run(1.6); ok(got("pup_down") >= 1, "and that is the end of him")
	way(); q = one("sword", 3.0); q.hp = 200; r = one("sword", 4.4); r.hp = 200; run(0.25, {"thread": true, "thread_p": true}); hit({"thread": true}, 0.45); ok(swung("slam") == 1 and q.hp < 180 and r.hp < 200, "HIT slams him over the shoulder onto the others")
	way(); q = one("sword", 3.0); q.hp = 200; run(0.25, {"thread": true, "thread_p": true}); run(0.4, {"thread": true, "dash_p": true}); ok(swung("knee") == 1 and q.hp < 200 and q.v.y > 0, "DASH reels him in, the knee sends him up (%s)" % q.st); ok(p.dash_ok, "and gives the dash back")
	way(); q = one("sword", 3.0); q.hp = 200; run(0.25, {"thread": true, "thread_p": true}); run(0.1, {"thread": true, "jump": true, "jump_p": true}); ok(got("tossed") == 1 and q.st == "air" and p.v.y > 5, "JUMP with a strong one: both go up")
	way(); q = one("hang", 3.0); run(0.12, {"thread": true, "thread_p": true}); ok(p.wv.q == null, "one that hangs is a ring, not a prey"); way(); q = one("sword", 3.0); run(0.12, {"thread": true, "thread_p": true, "y": 1.0}); ok(p.wv.q == null, "UP + THREAD means the ring")
	way(); q = one("sword", 3.0); run(0.3, {"thread": true, "thread_p": true}); p.hurt(p.p + Vector2(1, 0), "puppet"); run(0.02); ok(p.wv.q == null and q.st != "snared", "who is hurt loses him"); way(); q = one("sword", 3.0); run(3.0, {"thread": true, "thread_p": true}); ok(p.wv.q == null and got("hurl") == 1, "nobody is whirled for ever")
	way(); q = one("sword", 3.0); q.hp = 200; run(0.3, {"thread": true, "thread_p": true}); run(0.05, {"x": 1.0}); run(0.1, {"thread": true, "thread_p": true, "x": 1.0}); ok(got("hurl") == 1 and p.wv.q == null and got("snare") == 1, "whom he threw he cannot pull back out of the air")
	way(); q = one("sword", 3.0); q.hp = 200; for i in 3: run(0.2, {"thread": true, "thread_p": true}); run(0.15, {"thread": true, "jump": true, "jump_p": true})
	ok(got("snare") == 2, "tossed up he is caught once more, then he must come down (%d)" % got("snare")); run(3.0); q.st = "wait"; q.t = -99.0; q.p.x = p.p.x + 2.5; run(0.1, {"thread": true, "thread_p": true}); ok(got("snare") == 3, "after that again (%d, %s)" % [got("snare"), q.st])
	name_ = "your puppet"; way(); q = one("sword", 3.0); q.hp = 8; run(0.25, {"thread": true, "thread_p": true}); run(0.1, {"thread": true, "jump": true, "jump_p": true}); ok(got("taken") == 1 and p.wv.mate == q, "a weak one's string is yours"); ok(w.puppets.alive().is_empty(), "he is none of theirs any more")
	run(0.6); r = one("sword", 2.0); r.hp = 200; hit({}, 0.35); ok(seen.filter(func(e): return e.type == "pup_hit" and e.get("mate", false)).size() == 1, "he does your blow after you"); p.safe = 0; var h: int = p.hearts; p.hurt(p.p + Vector2(1, 0), "puppet"); ok(p.hearts == h and p.wv.mate == null, "and takes one blow for you")
	name_ = "stitch"; way(); q = one("sword", 1.6); r = one("sword", 3.0); q.hp = 200; r.hp = 200; run(0.2, {"dash_p": true, "x": 1.0}); ok(got("stitch") == 2, "DASH through two sews both (%d)" % got("stitch")); hit({}, 0.3); ok(swung("draw") == 1 and got("draw") == 1 and q.hp < 200 and r.hp < 200, "HIT draws the thread tight"); ok(absf(q.p.x - r.p.x) < 1.6, "and they are together (%.1f)" % absf(q.p.x - r.p.x))
	way(); q = one("sword", 1.6); run(0.2, {"dash_p": true, "x": 1.0}); run(5.0); hit({}, 0.2); ok(swung("draw") == 0, "a stitch does not hold for ever")
	name_ = "thrown"; way(); q = one("sword", 2.0); q.hp = 200; w.puppets.throw_(q, Vector2(20, 5), "launch"); r = one("sword", 5.0); r.hp = 200; run(0.5); ok(r.hp < 200 and q.hp < 200, "one that flies hurts the next one and himself"); run(1.5); ok(q.st in ["down", "wait", "rest"] or q.done, "and gets up again (%s)" % q.st)
	way(Vector2(-524, -36)); q = one("sword", 1.0); q.hp = 200; q.x1 = -522.6; w.puppets.throw_(q, Vector2(20, 5), "launch"); run(2.5); ok(got("off") == 0 and got("ring_out") == 1 and q.done, "over the edge he is gone")
	name_ = "king"; hall(); b.go("stuck", 1); b.hold = 5.0; b.limbs[1].p = Vector2(p.p.x + 5.0, b.fy + 0.6); var hp: float = b.hp; hold(); run(0.6); ok(b.hp < hp, "the reel reaches his rope or hand (%.1f)" % (hp - b.hp))
	hall(); q = one("sword", 3.0); run(0.9, {"thread": true, "thread_p": true}); hp = b.hp; run(1.5, {"x": 1.0}); ok(b.hp < hp - 20 and got("bowl") >= 1, "thrown at the king it hurts him (%.0f)" % (hp - b.hp))
	hall(); w.off["weave"] = true; q = one("sword", 3.0); run(0.12, {"thread": true, "thread_p": true}); ok(p.wv.q == null, "--off=weave: the old rules")
	# what a second pair of eyes found (2026-12-27)
	name_ = "review"; way(); q = one("sword", 1.6); q.hp = 200; run(0.2, {"dash_p": true, "x": 1.0}); p.counter_t = 0.6; hit({}, 0.2); ok(swung("counter") + swung("toss") == 1, "a dodge at the last moment is answered with the counter, sewn or not")
	hall(); b.go("stuck", 1); b.hold = 5.0; b.limbs[1].p = Vector2(p.p.x + 4.0, b.fy + 1.0); hp = b.hp; run(0.3, {"dash_p": true, "x": 1.0}); hit({}, 0.3); ok(hp - b.hp >= 14, "sewn to his hand the pull goes into the rope (%s %.1f)" % [str(swung("draw")), hp - b.hp])
	way(); r = one("sword", 1.5); r.hp = 200; run(0.32, {"jump": true, "jump_p": true}); run(0.6, {"y": -1.0, "hit": true, "hit_p": true}); run(0.3); ok(got("meteor") == 1 and swung("bounce") == 0, "METEOR out of a jump, done as MOVES says (%d, bounce %d)" % [got("meteor"), swung("bounce")])
	way(); run(0.3, {"jump": true, "jump_p": true}); run(0.07, {"y": -1.0, "hit": true, "hit_p": true}); run(0.1, {"y": -1.0}); ok(swung("bounce") == 1, "a tap is still the bounce")
	way(); q = one("sword", 0.2); up_(2.6); p.v.y = -3; run(0.12, {"y": -1.0, "hit": true, "hit_p": true}); ok(swung("bounce") == 1, "with somebody under him at once")
	way(Vector2(-520.4, -36)); up_(1.0); q = one("sword", -3.4); q.p.y = -36 + 0.95; q.struck_t = 0.3; a = p._pick(Vector2(1, 0)); run(0.10, {"x": 1.0, "thread": true, "thread_p": true}); ok(got("snare") == 0, "over a gap THREAD means the ring (%s)" % str(a != null))
	way(); q = one("sword", 3.0); q.hp = 200; run(0.25, {"thread": true, "thread_p": true}); p.lift_to(Vector2(-532, -36), false); ok(p.wv.q == null and q.st != "snared", "who is carried back lets go of him")
	hall(); b.limbs[0].p = Vector2(p.p.x + 12, b.fy + 9); b.limbs[0].out = true; q = one("sword", 3.0); q.hp = 200; r = one("sword", 7.0); r.hp = 200; run(0.7, {"thread": true, "thread_p": true}); var rh: float = r.hp; r.st = "wait"; r.t = -99.0; r.p.x = p.p.x + 7.0; run(0.6, {"x": 1.0}); ok(r.hp < rh, "who points at a puppet hits the puppet, not the king (%.0f)" % (rh - r.hp))
	way(); q = one("sword", 3.0); q.hp = 200; run(0.4, {"hit": true, "hit_p": true}); run(0.25, {"hit": true, "thread": true, "thread_p": true}); run(0.2, {"thread": true}); ok(p.wv.q == q and swung("yoyo") == 0, "a wound arm is forgotten when he takes somebody (%s %d)" % [p.wv.q == q, swung("yoyo")])
	way(); q = one("sword", 3.0); r = one("sword", -9.0); r.p.y += 1.6; r.y += 1.6; run(0.6, {"thread": true, "thread_p": true}); run(0.8, {"x": -1.0}); ok(got("bowl") >= 1 and not r.up(), "thrown his way he finds the next one, and with a full swing that one falls too (%d, %.0f)" % [got("bowl"), r.hp])
	way(); q = one("sword", 3.0); r = one("sword", 6.0); var r2 = one("sword", 8.0); run(0.6, {"thread": true, "thread_p": true}); r.p.x = p.p.x + 7.0; r2.p.x = p.p.x + 9.5; r.st = "wait"; r2.st = "wait"; r.t = -99.0; r2.t = -99.0; r.hp = w.puppets.life("sword"); r2.hp = r.hp; run(1.2, {"x": 1.0}); ok(not r.up() and not r2.up(), "a full swing goes through two fresh ones (%.0f %.0f)" % [r.hp, r2.hp])
	hall(); b.limbs[0].cut = true; b.limbs[0].hp = 0.0; b.struck("body0", p.wv.blow("draw", 20, 5, "push"), Vector2(1, 0), Vector2.ZERO); ok(b.limbs[0].hp == 0.0, "a hand that is cut off does not come back to life")
	way(); q = one("sword", 3.0); run(0.75, {"thread": true, "thread_p": true}); run(1.2, {"x": 1.0}); ok(got("pup_down") == 1, "thrown with a full swing a fresh one is done for (%.0f left)" % q.hp)
	way(); for i in 12: run(0.32, {"hit": true, "hit_p": true}); run(0.02)
	ok(p.p.y < -32.0, "nobody hangs in the air by winding up"); up_(5.0); q = one("sword", 1.4); q.hp = 9999; q.kind = "hang"; q.p.y = p.p.y; for i in 8: run(0.30, {"hit": true, "hit_p": true}); run(0.05); q.p = Vector2(p.p.x + 1.4, p.p.y)
	ok(p.ground or p.p.y < -31.5, "nor by hitting the same thing again and again with the reel (%.1f)" % (p.p.y + 36))
	name_ = "race"; w = World.new(); w.build(); p = Player.new(); p.w = w; p.spawn(w.checks[0]); seen = []; hit({"y": -1.0}); ok(swung("lash") == 1, "without the king nothing is new")
	print("weave: %d of %d passed" % [n - fails, n]); quit(int(fails > 0))
