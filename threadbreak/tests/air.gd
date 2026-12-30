extends SceneTree
# godot --headless --path . -s tests/air.gd   : 16.0, THE LANE. Up with him, then: pull him back, go after him, or leave him to hit the one behind. In the air: through him, off him, down with the foot, down with the whole weight. A blow met = thrown where the stick points
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
const FL := -38.6
var fails := 0; var n := 0; var seen := []; var w; var p; var b; var name_ := ""; var A; var B; var home := {}; var top := 0.0; var d := 99.0      # members: a lambda keeps its own copy of a local
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + name_ + ": " + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func man(x: float, still := true): var q = w.puppets.put("sword", x, FL, -380.4, -367.2); q.t = -99.0 if still else 0.0; q.x0 = -401.0; q.face = -1.0; home[q] = x; return q
## he stands in the lane, A before him, B behind A
func lane(gap := 5.0, at := -377.0) -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.me = p; w.puppets.build(false); w.puppets.groups.clear(); w.puppets.list.clear(); for a in w.anchors: if absf(a.p.x - at) < 14.0: a.on = false
	p.spawn(Vector2(at, FL)); p.face = 1.0; p.safe = 9.0; A = man(at + 1.9); B = man(at + 1.9 + gap) if gap > 0 else null; w.stays.list.clear(); run(0.1); seen = []
func run(s: float, o := {}, stop: Callable = Callable()) -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s - 0.0001:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		for q in [A, B]: if q != null and q.st == "wait": q.t = -99.0; q.p.x = home.get(q, q.p.x)
		if stop.is_valid() and stop.call(): return true
	return not stop.is_valid()
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func swung() -> Array: return seen.filter(func(e): return e.type == "swing").map(func(e): return e.id)
func hit(o := {}, s := 0.02) -> void: var i := {"hit": true, "hit_p": true}; i.merge(o); run(s, i)
func met(id: String, s := 0.6, o := {}) -> bool: return run(s, o, func(): return seen.any(func(e): return e.type == "pup_hit" and e.why == id))
func up(x := 0.0) -> bool: hit({"x": x, "y": 1.0 if x == 0.0 else 0.72}); return met("upper", 0.4)
func high(q) -> float: return q.p.y - FL - q.half.y
## up, after him, one blow in the air
func chain() -> void: up(); run(0.03); run(0.12, {"jump": true, "jump_p": true}); run(0.3, {"jump": true}, func(): return p.p.distance_to(A.p) < 2.2 and p.v.y < 7.0); hit(); met("air"); run(0.10); seen.clear()
func _init() -> void:
	name_ = "up"; lane(); var bx: float = B.p.x; run(0.05, {"y": 1.0}); ok(p.mind.now.get("id") == "upper" and p.mind.now.get("say") == "LAUNCH", "UP with one before him: LAUNCH (%s, %s)" % [p.mind.now.get("id"), p.mind.now.get("say")])
	ok(up() and p.ground and p.p.y < FL + 1.2, "UP + HIT: his feet stay on the floor (%s)" % str(swung())); top = 0.0; for i in 100: run(T.DT); top = maxf(top, high(A))
	ok(top > 3.6 and top < 6.5, "and he goes up (%.1f m)" % top); ok(absf(A.p.x - p.p.x) < 4.0, "straight up"); ok(B.st == "wait" and absf(B.p.x - bx) < 0.1, "the one behind does not know anything about it")
	lane(); w.puppets.list.clear(); A = null; B = null; hit({"y": 1.0}); run(0.2); ok(swung() == ["rise"], "nobody there: up himself, as before (%s)" % str(swung()))

	lane(); run(0.05, {"x": 0.62, "y": 0.5}); ok(p.mind.now.get("id") == "upper", "a thumb on the slant is up as well (%s)" % p.mind.now.get("id")); run(0.05, {"x": 0.9, "y": 0.35}); ok(p.mind.now.get("id") != "upper", "but not when he only runs at him (%s)" % p.mind.now.get("id"))
	name_ = "go after him"; lane(); up(); run(0.06); ok(p.air.says("jump") == "CHASE" and p.air.says("thread") == "PULL BACK", "the buttons say so (%s, %s)" % [p.air.says("jump"), p.air.says("thread")]); run(0.45, {"jump": true, "jump_p": true}, func(): return p.p.distance_to(A.p) < 1.9 and p.p.y > FL + 2.6)
	ok(got("chase") == 1 and p.p.distance_to(A.p) < 1.9 and p.p.y > FL + 2.5, "JUMP takes him to him (%.1f m from him, %.1f m up)" % [p.p.distance_to(A.p), p.p.y - FL]); ok(A.p.y >= p.p.y - 1.2, "from below")
	run(0.2, {"jump": true}, func(): return p.v.y < 7.0); hit(); ok(met("air"), "and there HIT meets him"); hit(); ok(met("heel"), "twice (%s)" % str(swung())); ok(high(A) > 1.5 and not p.ground, "both stay up")
	lane(); up(); run(1.6); p.safe = 9; seen.clear(); run(0.1, {"jump": true, "jump_p": true}); ok(got("chase") == 0 and got("jump") == 1, "when he lies there again JUMP is only a jump")

	name_ = "pull him back"; lane(); up(); run(0.30); var h0 := high(A); run(0.05, {"thread": true, "thread_p": true}); run(0.30); ok(got("recall") == 1 and got("hurl") == 0, "THREAD, short: back to him, not thrown"); ok(absf(A.p.x - p.p.x) < 2.6 and (A.p.x - p.p.x) * p.face > 0.5, "he comes down before him (%.1f m, was %.1f up)" % [A.p.x - p.p.x, h0]); ok(A.st in ["air", "pulled"], "and hangs there a moment (%s)" % A.st); seen.clear(); hit(); ok(met("lash") or got("pup_hit") > 0, "long enough for the next one (%s)" % str(swung()))
	lane(); up(); run(0.30); run(0.6, {"thread": true, "thread_p": true}); ok(p.wv.q == A and p.wv.turns > 0.3, "THREAD held: round him, as before")

	name_ = "leave him"; for gap in [2.6, 4.0, 5.5]:
		lane(gap); bx = B.p.x; var hb: float = B.hp; up(0.7); d = 99.0; run(1.2, {}, func(): d = A.p.distance_to(B.p); return got("bowl") > 0); ok(got("bowl") == 1 and d < 1.9 and B.hp < hb, "one %.1f m behind him: he flies into him, body against body (%.1f m)" % [gap, d]); run(0.3); ok(absf(B.p.x - bx) > 1.0, "who flies as well (%.1f m)" % (B.p.x - bx))
	lane(5.5); home.erase(B); up(0.7); B.t = 0.0; ok(B.stare > 0.0 and B.st == "wait", "whom he flies at sees him"); run(1.2, {}, func(): return got("bowl") > 0); ok(got("bowl") == 1, "and stands there, though he was on his way")
	lane(-1.0); up(0.7); top = 0.0; run(1.3, {}, func(): top = maxf(top, high(A)); return A.st == "down"); ok(top > 1.2 and A.p.x - p.p.x > 4.0, "nobody behind him: up and away (%.1f m up, %.1f m)" % [top, A.p.x - p.p.x])
	lane(); bx = B.p.x; up(0.7); run(0.10); ok(B.st == "wait" and absf(B.p.x - bx) < 0.05, "until he is there nothing happens to the other one")
	name_ = "over him"; lane(); up(-0.7); run(0.8); ok(A.p.x < p.p.x - 1.0, "the stick back: over his head (%.1f m)" % (A.p.x - p.p.x))

	name_ = "through"; lane(); chain(); var s0 := signf(A.p.x - p.p.x); p.dash_cd = 0.0; ok(p.air.says("dash") == "THROUGH", "DASH says so (%s)" % p.air.says("dash")); run(0.02, {"x": s0, "dash_p": true}); run(0.22); ok(got("dash") == 1 and seen.any(func(e): return e.type == "pup_hit" and e.why == "through") and signf(p.p.x - A.p.x) == s0, "DASH: through him, he is on the other side (%.1f)" % (p.p.x - A.p.x)); ok(A.st == "air" and high(A) > 1.0, "he turns in the air"); seen.clear(); hit(); run(0.25); ok(swung() == ["draw"], "HIT then draws the thread tight (%s)" % str(swung()))
	name_ = "off him"; lane(); chain(); p.p = A.p + Vector2(-0.3, 1.7); p.v = Vector2(0, -2); var y0: float = p.p.y; run(0.03, {"y": -1.0, "hit": true, "hit_p": true}); run(0.5, {"y": -1.0}, func(): return got("pup_hit") > 0); run(0.22); ok("bounce" in swung() and p.v.y > 3.0 and p.p.y > y0 and p.p.y > A.p.y + 1.5, "DOWN + HIT, short: up off him (%.1f m over him)" % (p.p.y - A.p.y)); ok(A.st == "air", "he only sinks (%s)" % A.st)
	lane(); up(); run(0.03); run(0.12, {"jump": true, "jump_p": true}); run(0.3, {"jump": true}, func(): return p.v.y < 7.0); seen.clear(); hit({"y": -1.0}); run(0.5, {}, func(): return seen.any(func(e): return e.type == "pup_hit" and e.why == "bounce")); ok(seen.any(func(e): return e.type == "pup_hit" and e.why == "bounce") and p.v.y > 8.0, "straight after him, DOWN + HIT short: over him and off his back (%s, %.1f)" % [str(swung()), p.v.y])
	lane(4.0); chain(); A.hp = 40.0; d = 0.0; hit({"x": 0.72, "y": -0.72}); run(0.6, {"x": 0.72, "y": -0.72}, func(): d = p.hit_dir.y if p.hit_t < 9.0 and not p.hit_done else d; return seen.any(func(e): return e.type == "pup_hit" and e.why == "dive")); ok(d < -0.5 and A.v.y < -8.0, "the foot, from beside him: up and over first, then really down (%.2f, he goes %.1f)" % [d, A.v.y])
	name_ = "down with the foot"; lane(4.0); chain(); A.hp = 40.0; p.p.y = maxf(p.p.y, A.p.y + 0.8); hit({"x": 0.72, "y": -0.72}); ok(p.id == "dive", "DOWN and forward + HIT (%s)" % p.id); ok(met("dive", 0.5, {"x": 0.72, "y": -0.72}), "meets him"); run(0.12); ok(p.v.y > 5.0 and A.v.y < -10.0, "the hero springs off, the other one goes down (%.0f, %.0f)" % [p.v.y, A.v.y]); run(0.6, {}, func(): return seen.any(func(e): return e.type == "floored" and e.hard) or got("bowl") > 0); ok(seen.any(func(e): return e.type == "floored" and e.hard) or got("bowl") > 0, "and he goes down along the way of the foot")
	lane(4.0); w.puppets.list.clear(); p.p = Vector2(-377.0, FL + 5.0); p.ground = false; hit({"x": 0.72, "y": -0.72}); run(1.0, {}, func(): return p.ground); ok(p.ground and p.p.x > -375.0 and p._locked(), "nobody there: he lands and it costs him"); run(0.45); ok(not p._locked() and p.hit_t < 0, "less than half a second")
	name_ = "down with all of it"; lane(1.4); chain(); run(0.45, {"y": -1.0, "hit": true, "hit_p": true}); ok(p.id == "meteor" and p.power > 0.4 and p.p.y > FL + 2.0, "DOWN + HIT held: he draws it up there (%s, %.2f, %.1f m)" % [p.id, p.power, p.p.y - FL]); run(1.0, {"y": -1.0}, func(): return got("meteor") > 0); ok(got("meteor") == 1 and p.ground, "let go: down"); run(0.1); ok(high(B) > 0.3 or B.st in ["air", "ripe", "limp", "gone", "fly", "hurl"], "who stands near goes up (%s)" % B.st)
	var free := []; for alone in [false, true]: lane(2.6); if alone: w.puppets.list.clear()
	for alone in [false, true]:
		lane(2.6); if alone: w.puppets.list.clear()
		p.p = Vector2(A.p.x - 0.6, FL + 4.5); p.ground = false; p.v = Vector2.ZERO; run(0.35, {"y": -1.0, "hit": true, "hit_p": true}); run(1.0, {"y": -1.0}, func(): return got("meteor") > 0); var u := 0.0; while p._locked() and u < 2.0: run(T.DT); u += T.DT
		free.append(u)
	ok(free[1] > free[0] + 0.15 and free[1] < 0.7, "missed it holds him longer than met (%.2f, %.2f s)" % [free[1], free[0]])

	name_ = "met and thrown"; for q in [["the stick on", 0.8, 0.0, 1.0], ["the stick back", -0.8, 0.0, -1.0]]:
		lane(); p.safe = 0.0; p.air.clear(); A.face = -1.0; A.p.x = p.p.x + 1.9; hit(); p.safe = 0.0; p.hurt(A.p, "puppet"); ok(got("guard") + w.events.filter(func(e): return e.type == "guard").size() == 1, "%s: the blade is met" % q[0]); p.safe = 9.0; run(0.12, {"x": q[1]}); ok(p.mind.now.get("say") == "THROW HIM", "then HIT is THROW HIM (%s)" % p.mind.now.get("say")); seen.clear(); hit({"x": q[1]}); run(0.5, {"x": q[1]}, func(): return got("pup_hit") > 0); var x0: float = A.p.x; run(0.35); ok(swung() == ["toss"] and (A.p.x - p.p.x) * q[3] > 1.5 and (A.p.x - x0) * q[3] > 1.5, "he flies there (%s, %.1f m)" % [str(swung()), A.p.x - x0])
	lane(); p.safe = 0.0; hit(); p.hurt(A.p, "puppet"); p.safe = 9.0; run(0.1, {"y": 1.0}); hit({"y": 1.0}); run(0.5, {"y": 1.0}, func(): return seen.any(func(e): return e.type == "pup_hit" and e.why == "toss")); top = 0.0; for i in 60: run(T.DT); top = maxf(top, high(A))
	ok(top > 3.0, "the stick up: up, and the string goes on (%.1f m)" % top)

	name_ = "out of it"; lane(); up(); run(0.08); run(0.02, {"x": -1.0, "dash_p": true}); run(0.05); ok(p.dash_t > 0 or got("dash") == 1, "DASH out of the first blow"); lane(); chain(); run(0.03); p.safe = 0.0; p.alone = 9.0; hit(); var hurt_: bool = p.hurt(A.p, "puppet"); ok(not hurt_, "in the air a blow is met as well"); lane(); up(); run(0.07, {"jump": true, "jump_p": true}); ok(p.v.y > 5.0, "JUMP out of the first blow, at once")
	lane(); for a in w.anchors: a.on = false
	var ring = w.anchor(p.p.x + 3.0, FL + 9.0); ring.on = true; chain(); run(0.12, {"x": 0.3, "y": 1.0, "thread": true, "thread_p": true}); ok(p.a == ring, "THREAD out of the string to a ring")

	name_ = "the pause"; lane(4.0); chain(); p.p.y = maxf(p.p.y, A.p.y + 0.8); hit({"x": 0.72, "y": -0.72}); met("dive", 0.5); var at: Vector2 = p.p; B.hurt_t = 1.0; var tb: float = B.hurt_t; run(0.04, {"dash_p": true, "x": -1.0}); ok(p.p.distance_to(at) < 0.05 and p.air.hold > 0.0, "a heavy one: he stands still in the air for a moment (%.2f m)" % p.p.distance_to(at)); ok(B.hurt_t < tb, "the others do not"); seen.clear(); run(0.12, {"x": -1.0}); ok(got("dash") == 1, "what is pressed in it is not lost, and comes once (%d)" % got("dash"))
	name_ = "what was pressed"; lane(-1.0); w.puppets.list.clear(); p.id = ""; run(0.02, {"heavy_p": true}); run(0.1); hit(); run(0.03); seen.clear(); run(1.0); ok(swung().is_empty(), "pressed long before he can: forgotten (%s)" % str(swung())); lane(); hit(); run(0.03); hit(); run(0.02, {"dash_p": true, "x": -1.0}); seen.clear(); run(0.5); ok(swung().is_empty(), "HIT, then DASH: the last word counts (%s)" % str(swung()))
	name_ = "nothing for nothing"; lane(-1.0); chain(); p.dash_ok = false; p.flown.clear(); p.refunds = 0; for i in 3: A.hp = 40.0; A.ripe = 0.0; p.p = A.p + Vector2(-1.4, -0.2); hit(); run(0.3); p.dash_ok = p.dash_ok and i > 9
	ok(got("refund") <= 1, "three blows on one of them give the dash back once (%d)" % got("refund")); A.st = "gone"; seen.clear(); hit(); run(0.2); ok(got("refund") == 0 and got("pup_hit") == 0, "who is gone gives nothing")
	print("air: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)
