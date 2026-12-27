extends SceneTree
# godot --headless --path . -s tests/two.gd   : the rules of 2.0: letting go well, the bank, threads between two things, standing on a thread, stealing the charge
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Ties := preload("res://sim/ties.gd")
var fails := 0; var n := 0
func ok(c: bool, s: String) -> void:
	n += 1; if not c: fails += 1
	print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}; i.merge(o, true); return i
## a flat place without anybody
func flat() -> Array: var w := World.new(); w.box(-200, 200, -4, 0); var p := Player.new(); p.w = w; p.spawn(Vector2.ZERO); p.safe = 0; return [w, p]
## the hall, with a beast that does nothing
func hall(at := -5.0) -> Array: var w := World.new(); w.build(); var p := Player.new(); p.w = w; var b := Boss.new(); b.setup(w, p, 1); b.x = 195.0; b.on = true; b.horn.on = true; b.st = "still"; p.spawn(Vector2(195.0 + at, 4)); p.safe = 0; b.face = -1.0; return [w, p, b]
func go(g: Array, i: Dictionary, s := 1) -> void:
	for k in s:
		g[1].tick(i, T.DT); if g.size() > 2: g[2].tick(T.DT)
		g[0].tick(T.DT); i.jump_p = false; i.hit_p = false; i.thread_p = false; i.dash_p = false
func heard(g: Array, type: String) -> Array: return g[0].events.filter(func(e): return e.type == type)
## he hangs on a ring, so far out (rad, + = the way he flies) and so fast along the circle
func swing(ang: float, speed: float, side := 1.0) -> Array:
	var g := flat(); var a = g[0].anchor(0, 14); var p = g[1]; p.a = a; p.length = 7.0; p.want = 7.0; p.p = a.p + Vector2(sin(ang), -cos(ang)) * 7.0; p.prev = p.p; p.v = Vector2(cos(ang), sin(ang)) * speed * side; p.ground = false; p.face = side; return g
func _init() -> void:
	letting_go(); bank(); steal(); tying(); pulling(); hall_things(); rail(); bow(); chain(); small(); twice()
	print("two: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)

func letting_go() -> void:
	var got := []
	for q in [[0.1, 14.0], [0.45, 14.0], [0.62, 15.0], [0.80, 18.0]]: var g := swing(q[0], q[1]); var was: float = g[1].v.length(); g[1].quality_dir = Vector2(1, 0); g[1]._let_go(false); got.append([g[1].v.length() / was, heard(g, "let_go")[0].tier])
	ok(got[0][1] == 0 and absf(got[0][0] - 1.0) < 0.005, "let go at the bottom: nothing gained (%.3f)" % got[0][0])
	ok(got.map(func(q): return q[1]) == [0, 1, 2, 3], "four ways to let go: %s" % str(got.map(func(q): return q[1])))
	ok(absf(got[1][0] - 1.05) < 0.005 and absf(got[2][0] - 1.10) < 0.005 and absf(got[3][0] - 1.15) < 0.005, "they give 5, 10 and 15 %%: %s" % str(got.map(func(q): return snappedf(q[0], 0.001))))
	var g := swing(0.8, 26.5); g[1]._let_go(false); ok(g[1].v.length() <= T.CAP + 0.001, "never over the top speed (%.1f)" % g[1].v.length())
	g = swing(0.8, 18.0, -1.0); g[1]._let_go(false); ok(heard(g, "let_go")[0].tier == 0, "swinging back down is no good moment")
	# half a blink too late still counts
	g = swing(1.0, 16.0); g[1].ripe_t = 0.03; g[1].ripe_best = 0.95; g[1]._let_go(false); ok(heard(g, "let_go")[0].tier == 3, "0.03 s after the best moment still counts")
	g = swing(1.0, 16.0); g[1].ripe_t = 0.09; g[1].ripe_best = 0.95; g[1]._let_go(false); ok(heard(g, "let_go")[0].tier < 3, "0.09 s after it does not")

func bank() -> void:
	var g := swing(0.80, 18.0); g[1]._let_go(false); var b0: float = g[1].bank; ok(b0 > 15, "a perfect one fills the bank (%.0f)" % b0)
	go(g, press(), int(1.9 * 120)); ok(g[1].bank == b0, "for two seconds it keeps"); go(g, press(), 240); ok(g[1].bank < b0 and g[1].bank >= 0, "then it runs out slowly (%.0f)" % g[1].bank)
	g = flat(); for k in 30: g[1].save_up(40, "test")
	ok(g[1].bank == 100, "a hundred is all it holds")
	g = flat(); go(g, press({"x": 1.0}), 600); ok(g[1].bank == 0, "running does not fill it")
	# a second dash in the air
	for has in [0.0, 60.0]:
		g = flat(); g[1].p.y = 12; g[1].ground = false; g[1].dash_ok = false; g[1].bank = has; go(g, press({"x": 1.0, "dash_p": true})); go(g, press(), 2)
		ok((g[1].dash_t > 0) == (has > 0) and (has == 0 or g[1].bank < has - 20), "another dash in the air with %d saved: %s, %d left" % [has, str(g[1].dash_t > 0), g[1].bank])
	# the strong blows take what is saved
	var hurt := []
	for has in [0.0, 100.0]: g = hall(4.0); g[1].bank = has; g[1].face = -1.0; var h: float = g[2].hp; g[1]._begin("heavy", Vector2.LEFT); g[1].power = 1.0; go(g, press(), 40); hurt.append(h - g[2].hp)
	ok(hurt[1] > hurt[0] * 1.15 and hurt[1] < hurt[0] * 1.4 and g[1].bank < 70, "a heavy blow with a full bank: %.0f instead of %.0f" % [hurt[1], hurt[0]])

func charging(at := -9.0) -> Array: var g := hall(at); g[2].st = "charge"; g[2].t = 0.4; g[2].vx = -17.0; g[2].px = g[2].x; g[2]._touch(T.DT); return g
func steal() -> void:
	for q in [[Vector2(0, 1), "up"], [Vector2(1, 0), "behind it"], [Vector2.ZERO, "nowhere: into the bank"]]:
		var g := charging(); g[1].p = Vector2(188, 8); g[1].ground = false; g[1].v = Vector2.ZERO; g[1]._catch(g[2].horn); go(g, press({"thread": true, "x": q[0].x, "y": q[0].y}), 3); var vb: float = absf(g[2].vx); go(g, press({"x": q[0].x, "y": q[0].y})); var v: Vector2 = g[1].v
		ok(heard(g, "steal").size() == 1 and vb < 16.0 and v.length() < T.CAP, "stolen, thrown %s: %s, the beast %.0f m/s, bank %.0f" % [q[1], str(v.snapped(Vector2.ONE)), vb, g[1].bank])
		if q[1] == "up": ok(v.y > 15, "up is up")
		if q[1] == "behind it": ok(v.x > 12, "behind it is behind it")
	var g := charging(); g[1].p = Vector2(188, 8); g[1].ground = false
	for k in 4: g[1]._catch(g[2].horn); go(g, press({"thread": true}), 2); go(g, press(), 1); g[2].st = "charge"; g[1].p = Vector2(g[2].x - 6, 8); g[2].horn.cool = 0
	ok(heard(g, "steal").size() == 1, "once in a charge"); ok(absf(g[2].vx) > 9, "and it does not stand still for it (%.0f)" % g[2].vx)
	g = hall(); g[1].p = Vector2(188, 8); g[1].ground = false; g[1]._catch(g[2].horn); go(g, press({"thread": true}), 3); ok(heard(g, "steal").is_empty(), "nothing to steal from a beast that stands")

func tying() -> void:
	var g := flat(); var a = g[0].anchor(-4, 9); var b = g[0].anchor(4, 9); var p = g[1]; p.p = Vector2(-4, 3); p.ground = false; p._catch(a)
	go(g, press({"thread": true, "y": -1.0}), 4); go(g, press({"thread": true, "y": -1.0, "jump": true, "jump_p": true})); ok(p.a == null and g[0].ties.carry == a, "DOWN + JUMP on the thread leaves it tied there"); ok(p.v.y < 6, "and he drops, he does not hop (%.1f)" % p.v.y)
	p.p = Vector2(3, 3); p.v = Vector2.ZERO; go(g, press({"thread": true, "thread_p": true, "x": 1.0})); ok(g[0].ties.lines.size() == 1 and g[0].ties.carry == null and p.a == b, "the next thing he catches is tied to it, and he hangs there as always")
	g = flat(); a = g[0].anchor(-4, 9); g[0].ties.take(a); go(g, press(), int(Ties.CARRY * 120) + 5); ok(g[0].ties.carry == null, "an end nobody ties falls down after %.0f s" % Ties.CARRY)
	# the trap keeps an end in his hand
	g = hall(-13); go(g, press({"y": -1.0, "thread": true, "thread_p": true})); ok(not g[0].trap.is_empty() and g[0].ties.carry != null, "a trap: its end stays in his hand"); go(g, press(), 6); go(g, press({"jump": true, "jump_p": true}), 20); go(g, press({"thread": true, "thread_p": true, "jump": true}), 2)
	ok(g[0].ties.lines.size() == 1 and g[0].trap.is_empty(), "then a ring: a thread from the floor to the ring")
	# two at most, the oldest goes
	g = flat(); var q := []; for i in 6: q.append(g[0].anchor(i * 4.0, 9))
	for i in 3: g[0].ties.take(q[i * 2]); g[0].ties.tie(q[i * 2 + 1])
	ok(g[0].ties.lines.size() == 2 and g[0].ties.lines[0].a == q[2], "two threads at once, the oldest makes room")
	# what cannot be
	g = flat(); g[0].box(-1, 1, 5, 14); a = g[0].anchor(-4, 9); b = g[0].anchor(4, 9); var far = g[0].anchor(40, 9); g[0].ties.take(a)
	ok(g[0].ties.why_not(b) == "wall" and g[0].ties.why_not(far) == "far" and g[0].ties.why_not(a) == "same", "not through a wall, not too far, not to itself"); g[0].ties.tie(b); ok(g[0].ties.lines.is_empty() and heard(g, "tie_no").size() == 1, "and he is told")
	# an end that goes away takes the thread with it
	g = flat(); a = g[0].anchor(-4, 9); b = g[0].anchor(4, 9); g[0].ties.take(a); g[0].ties.tie(b); b.on = false; go(g, press(), 2); ok(g[0].ties.lines.is_empty(), "an end that is gone takes the thread along")
	# weights and winches are for tying: never in the way of a swing
	g = hall(-9); g[1].p.y = 9; g[1].ground = false; go(g, press({"x": 1.0})); ok(g[1].aim == null or not g[1].aim.tie, "without an end in his hand he never catches a weight")

func pulling() -> void:
	var f := func(ext: float, rate: float) -> float: return Ties.pull(ext, rate)
	ok(f.call(-1.0, 5.0) == 0.0 and f.call(1.0, -99.0) == 0.0 and f.call(99.0, 9.0) == Ties.MOST, "a slack thread does nothing, none ever pushes, none pulls harder than %.0f" % Ties.MOST)
	# a weight tied to a ring for half a minute: no energy from nowhere
	var g := hall(-14); g[2].on = false; var t = g[0].ties.things[0]; g[0].ties.take(g[0].anchors.filter(func(a): return absf(a.p.x - 187.5) < 0.1)[0]); g[0].ties.tie(t.an); var top := 0.0; var bad := 0; var late := 0.0
	for k in 3600: g[0].tick(T.DT); top = maxf(top, t.v.length()); bad += int(not t.p.is_finite() or not g[0].ARENA.has_point(t.p)); if k > 1200 and not g[0].ties.lines.is_empty(): late = maxf(late, t.v.length())
	ok(top < 14 and bad == 0, "half a minute on a thread: never faster than %.1f m/s, never outside" % top); ok(late < 3.0, "and it comes to rest (%.1f)" % late)
	# two ends in one place
	g = flat(); var a = g[0].anchor(0, 9); var th = g[0].ties.thing(0.0, 9.0, "plate"); g[0].ties.lines.append(g[0].ties.line(a, th.an)); for k in 200: g[0].tick(T.DT)
	ok(th.p.is_finite() and th.v.is_finite(), "no length is no accident")

func hall_things() -> void:
	# HIT on a weight breaks its chain, it comes down on the beast
	var g := hall(-2.0); var t = g[0].ties.things[0]; g[2].x = t.p.x; g[2].px = t.p.x; g[1].p = Vector2(t.p.x - 1.5, t.p.y); g[1].ground = false; var h: float = g[2].hp
	g[0].ties.struck(t, Vector2.RIGHT, 40.0, true); ok(not t.hang, "a strong blow breaks the chain"); go(g, press(), 90); ok(h - g[2].hp > 45 and g[2].stg > 34 and g[2].hitby.has("iron"), "it falls on the beast: %.0f life, %.0f balance" % [h - g[2].hp, g[2].stg])
	go(g, press(), int(Ties.BACK * 120) + 900); ok(t.hang and t.p.distance_to(t.home) < 0.3, "and is pulled up again")
	# a weight on its horn: the charge tears it down
	g = hall(-14); t = g[0].ties.things[1]; g[2].x = t.p.x - 1.0; g[2].face = -1.0; g[2]._touch(T.DT); g[0].ties.take(g[2].horn); g[0].ties.tie(t.an); ok(g[0].ties.lines.size() == 1, "a weight on its horn"); g[2].st = "charge"; g[2].t = 0; h = g[2].hp; var broke := false; g[1].safe = 9
	for k in 300: go(g, press()); broke = broke or not t.hang
	ok(broke and g[2].hitby.has("iron"), "it runs, the chain breaks, the weight comes after it: %s" % str(g[2].hitby)); ok(heard(g, "link").size() >= 3, "one thing led to another %d times" % heard(g, "link").size())
	# a ring on its horn: it tears itself off its feet
	g = hall(-14); g[2].x = 207; g[2]._touch(T.DT); g[0].ties.take(g[2].horn); g[0].ties.tie(g[0].anchors.filter(func(a): return absf(a.p.x - 210.0) < 0.1)[0]); g[2].st = "charge"; g[2].t = 0; g[1].safe = 9; var seen := {}; for k in 240: go(g, press()); seen[g[2].st] = true
	ok(seen.has("reel") and heard(g, "snap").size() == 1, "tied to a ring: it runs into the thread, the thread snaps, it stumbles"); ok(g[2].stg > 0 or seen.has("stagger"), "its balance suffers")
	# a winch winds up by itself
	g = hall(-14); g[1].safe = 99; var win = g[0].anchors.filter(func(a): return a.wind > 0)[0]; g[2].x = 185; g[2]._touch(T.DT); g[0].ties.take(g[2].horn); g[0].ties.tie(win); var x0: float = g[2].x; for k in 60: go(g, press())
	ok(absf(g[2].x - x0) > 0.4 and signf(g[2].x - x0) == signf(win.p.x - x0), "a winch drags it (%.1f m in half a second)" % (g[2].x - x0))
	# its own plate back in its face
	g = hall(4.0); t = g[0].ties.thing(200.5, 4.6, "plate"); h = g[2].hp; g[0].ties.struck(t, Vector2(-1, 0.1).normalized(), 12.0, false); go(g, press(), 50); ok(g[2].hitby.has("plate") and h - g[2].hp > 5, "a plate knocked at it: %.0f" % (h - g[2].hp)); for k in 3: t.p = Vector2(200.5, 5.0); t.rest = 0; g[0].ties.struck(t, Vector2(-1, 0.1).normalized(), 12.0, false); go(g, press(), 50)
	ok(t not in g[0].ties.things and g[0].ties.things.all(func(q): return q.kind == "weight"), "after two such blows it is scrap")
	# nothing on the floor hurts by itself
	g = hall(4.0); t = g[0].ties.thing(193, 4.6, "plate"); g[2].st = "charge"; g[2].vx = -17; g[1].safe = 9; go(g, press(), 60); ok(not g[2].hitby.has("plate"), "what he did not start is no blow")
	# he cuts a thread
	g = hall(-14); g[2].on = false; var p1 = g[0].anchor(181, 8); var p2 = g[0].anchor(187, 8); g[0].ties.take(p1); g[0].ties.tie(p2); g[0].ties.lines[0].age = 1.0; g[1].p = Vector2(184, 7.4); g[1].ground = false; g[1].v = Vector2.ZERO; go(g, press({"hit_p": true, "x": 1.0})); go(g, press(), 30); ok(g[0].ties.lines.is_empty() and heard(g, "cut").size() == 1, "HIT through a thread cuts it")

func taut(slope := 0.0) -> Array: var g := flat(); var a = g[0].anchor(-7, 6 - slope); var b = g[0].anchor(7, 6 + slope); g[0].ties.take(a); g[0].ties.tie(b); g[1].ground = false; return g
func rail() -> void:
	var g := taut(); var p = g[1]; p.p = Vector2(-5, 8); p.v = Vector2(8, -2); go(g, press(), 40); ok(p.line != null and absf(p.p.y - T.HY - 6.0) < 0.35, "he lands on a tight thread (feet at %.1f)" % (p.p.y - T.HY)); ok(p.v.x > 7, "and keeps his speed (%.1f)" % p.v.x)
	go(g, press({"x": 1.0, "jump": true, "jump_p": true})); ok(p.line == null and p.v.y > 13 and p.v.x > 7, "JUMP takes him off it")
	g = taut(-3.0); p = g[1]; p.p = Vector2(-6, 11); p.v = Vector2(6, -2); var top := 0.0; for k in 300: go(g, press({"x": 1.0})); if p.line: top = maxf(top, p.v.length())
	ok(top > 9 and top <= Ties.SLIDE + 0.01, "downhill he gets faster, up to %.0f" % top); ok(p.line == null, "at its end he flies on"); 
	g = taut(); p = g[1]; g[0].box(2, 4, 0, 9); g[0].ties.lines[0].t = 0.0; p.p = Vector2(-4, 8); p.v = Vector2(12, -2); go(g, press({"x": 1.0}), 200); ok(p.p.x < 2.0, "never through a wall (%.1f)" % p.p.x)
	g = taut(); p = g[1]; p.p = Vector2(0, 7); p.v = Vector2(0, -3); go(g, press(), 20); g[0].ties.clear(); go(g, press(), 40); ok(p.line == null and p.p.y < 6.5, "the thread is gone: he falls")
	g = taut(); p = g[1]; p.p = Vector2(0, 4); p.v = Vector2(0, 14); go(g, press({"jump": true}), 20); ok(p.line == null, "from below he goes through it")
	# a slope across its way
	g = hall(-13); var a = g[0].anchor(185, 4.4); var b = g[0].anchor(180.0, 14.0); g[0].ties.take(a); g[0].ties.tie(b); g[1].safe = 9; g[2].st = "charge"; g[2].face = -1.0; g[2].t = 0; var tripped := false; for k in 200: go(g, press()); tripped = tripped or g[2].st == "reel"
	ok(tripped and g[0].ties.lines.is_empty(), "a thread across its way brings it down, once")

	# from the floor to a hanging weight, across its way: it trips, and the weight comes down
	g = hall(-14); var t = g[0].ties.things[0]; g[2].x = 192; g[2].face = -1.0; g[0].ties.take(g[0].ties.peg(182.0, 4.1)); g[0].ties.tie(t.an); go(g, press(), 60); ok(t.hang, "a thread to a weight only holds it"); g[1].safe = 9; g[2].st = "charge"; g[2].t = 0; for k in 240: go(g, press())
	ok(heard(g, "trip").size() == 1 and g[2].hitby.has("iron"), "it runs through, trips, and the iron falls on it: %s, chain of %d" % [str(g[2].hitby), g[0].ties.best])
func bow() -> void:
	var sl := hall(-14); sl[0].ties.take(sl[0].ties.peg(178.0, 8.0)); sl[0].ties.tie(sl[0].ties.peg(190.0, 13.0)); sl[1].p = Vector2(184, 12.6); sl[1].v = Vector2.ZERO; sl[1].ground = false; go(sl, press(), 30); var sx: float = sl[1].p.x; go(sl, press({"y": -1.0}), 60)
	ok(sl[1].line != null and sl[1].line.draw > 0.6 and absf(sl[1].p.x - sx) < 1.5, "he can draw a sloping thread without sliding off (%.1f m)" % absf(sl[1].p.x - sx))
	var tops := []
	for hold in [0, 30, 66]:
		var g := taut(); var p = g[1]; p.p = Vector2(0, 7.2); p.v = Vector2(0, -2); go(g, press(), 24); go(g, press({"y": -1.0}), hold); go(g, press({"y": -1.0, "jump": true, "jump_p": true})); var y0: float = p.p.y; var top := y0; for k in 120: go(g, press({"jump": true})); top = maxf(top, p.p.y)
		tops.append(top - 6.0 - T.HY)
	ok(tops[1] > tops[0] + 0.5 and tops[2] > tops[1] + 0.8, "the further it is drawn the higher he flies: %s m" % str(tops.map(func(x): return snappedf(x, 0.1))))
	var g := taut(); var p = g[1]; p.p = Vector2(0, 7.2); p.v = Vector2(0, -2); go(g, press(), 24); go(g, press({"y": -1.0}), 240); ok(p.line == null and g[0].ties.lines.is_empty() and heard(g, "snap").size() == 1, "drawn too long it snaps")
	ok(Ties.stage(0.2) == 0 and Ties.stage(0.5) == 1 and Ties.stage(0.8) == 2 and Ties.stage(0.95) == 3, "four stages: 0 to 40, 70, 90 % and over")

func chain() -> void:
	var g := hall(-10); go(g, press()); var t = g[0].ties; for k in ["a", "b", "c", "d"]: t.link(k, Vector2.ZERO)
	ok(heard(g, "link").map(func(e): return e.n) == [1, 2, 3, 4], "links are counted"); go(g, press(), int(Ties.LINK * 120) + 3); t.link("test", Vector2.ZERO); ok(heard(g, "link")[-1].n == 1, "after %.1f s a new chain begins" % Ties.LINK)
	g = hall(-10); go(g, press()); for k in ["a", "b", "c", "d"]: g[0].ties.link(k, Vector2.ZERO)
	ok(g[1].bank == 20, "from the third on it fills the bank (%.0f)" % g[1].bank)

func small() -> void:
	# what he stands on gives him its speed when he jumps
	var g := flat(); var s = g[0].box(-2, 2, 0.6, 1.0, "thin"); g[1].p = Vector2(0, 1.0 + T.HY); g[1].ground = true; g[1].ground_s = s
	for k in 30: s.d = Vector2(4.0, 0) * T.DT; s.r.position += s.d; go(g, press())
	go(g, press({"jump": true, "jump_p": true})); ok(g[1].v.x > 3.0, "off a moving floor he takes its speed along (%.1f)" % g[1].v.x)
	# speed survives a landing if he jumps on at once
	var left := []
	for wait in [6, 40]:
		g = flat(); g[1].p.y = T.HY + 0.3; g[1].ground = false; g[1].v = Vector2(18, -10); go(g, press({"x": 1.0}), 6 + wait); left.append(g[1].v.x)
	ok(left[0] > 17.5 and left[1] < 14, "landing eats no speed for a tenth of a second: %s" % str(left.map(func(x): return snappedf(x, 0.1))))
	# the eye wants a ring, the ring is just gone: for a moment it is still caught
	g = flat(); var a = g[0].anchor(3, 9); g[1].p = Vector2(0, 3); g[1].ground = false; go(g, press({"x": 1.0})); g[1].p = Vector2(3.0 - 12.6, 9.0 - 1.2); g[1].aim = null; g[1].aim_was = a; g[1].aim_t = 0.05; go(g, press({"x": 1.0, "thread": true, "thread_p": true})); ok(g[1].a == a, "a ring that went out of reach 0.05 s ago is still caught")
	# the other stick aims by itself
	g = flat(); var l = g[0].anchor(-5, 6); var r = g[0].anchor(5, 6); go(g, press({"x": 1.0, "aim_x": -0.8, "aim_y": 0.5})); ok(g[1].aim == l, "the right stick points at the ring he means, wherever he runs")

## the same buttons, the same flight, to the last bit
func twice() -> void:
	var out := []
	for r in 2:
		var g := hall(-9); g[2].st = "think"; var rng := RandomNumberGenerator.new(); rng.seed = 5; var i := press(); var s := ""
		for k in 3600:
			if k % 9 == 0: i = press({"x": float(rng.randi() % 3 - 1), "y": float(rng.randi() % 3 - 1), "jump": rng.randf() < 0.5, "jump_p": rng.randf() < 0.3, "thread": rng.randf() < 0.6, "thread_p": rng.randf() < 0.4, "dash_p": rng.randf() < 0.1, "hit_p": rng.randf() < 0.3, "hit": rng.randf() < 0.3}); g[1].hearts = 4
			go(g, i); if not g[1].p.is_finite() or g[1].bank < 0 or g[1].bank > 100: s = "BROKEN"; break
		out.append(s + str(g[1].p) + str(g[2].hp) + str(g[0].events.size()))
	ok(out[0] == out[1] and not out[0].begins_with("BROKEN"), "thirty seconds of any buttons, twice: the same (%s)" % out[0])
