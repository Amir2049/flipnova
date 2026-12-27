extends SceneTree
# godot --headless --path . -s tests/motion.gd   : THE ART OF MOTION (docs/action-progress.md): an attack that is caught and becomes a way through
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0; o = o.duplicate()
	while u < s:
		p.tick(press(o), T.DT); if b: b.tick(T.DT)
		w.tick(T.DT); u += T.DT
		for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []
		for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hurts() -> int: return got("hurt")
## a bare floor and one ring that can be moved by hand
func bare(at := Vector2(0, 8), open := true) -> Object:
	w = World.new(); w.box(-80, 80, -4, 0); p = Player.new(); p.w = w; b = null; p.spawn(Vector2(0, 0)); seen = []
	var q = w.anchor(at.x, at.y); q.wrist = open; q.run = 1; return q
func carry(q, v: Vector2, s: float, o := {}) -> void:
	var u := 0.0; while u < s: q.v = v; q.p += v * T.DT; run(T.DT, o); u += T.DT
func hall(x := 208.0) -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(w.hall()); p.spawn(Vector2(x + w.ARENA.position.x - 172.0, w.ARENA.position.y)); seen = []; b.wake(); run(b.n("roar") + 0.05)
func _init() -> void:
	wrist(); lost(); king_wrist()
	print("motion: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)

func wrist() -> void:
	# --- the same ring standing, moving, turning back: its speed is given once
	var out := {}
	for k in ["still", "moving", "back"]:
		var q = bare(); p.p = Vector2(-3, 4); p.v = Vector2(4, 0); p.ground = false; var v: Vector2 = {"still": Vector2.ZERO, "moving": Vector2(14, 0), "back": Vector2(14, 0)}[k]; q.v = v
		run(T.DT, {"thread": true, "thread_p": true}); carry(q, v, 0.35, {"thread": true}); if k == "back": carry(q, -v, 0.25, {"thread": true})
		ok(p.a == q, "%s: he hangs on it" % k); ok((p.p - q.p).length() < 3.0, "%s: drawn up close, over what carries him (%.1f m)" % [k, (p.p - q.p).length()]); ok((p.v - q.v).length() <= T.W_SWING + 0.1, "%s: never round and round (%.1f)" % [k, (p.v - q.v).length()])
		q.v = v * (-1.0 if k == "back" else 1.0); run(T.DT, {"x": 1.0}); out[k] = p.v; ok(p.a == null and p.v.length() <= T.CAP + 0.1, "%s: let go at %.1f m/s" % [k, p.v.length()])
	ok(got("wrist") == 1, "it says so"); ok(out.moving.length() > out.still.length() + 1.0, "a moving one gives more than a still one (%.1f, %.1f)" % [out.moving.length(), out.still.length()])
	ok(out.moving.length() < 24.0, "and never twice its speed")
	# --- where to: the stick says it
	var ways := {}
	for s in [["over", Vector2(0, 1)], ["on", Vector2(1, 0)], ["back", Vector2(-1, 0)], ["down", Vector2(0, -1)], ["free", Vector2.ZERO]]:
		var q = bare(); p.p = Vector2(-3, 4); p.v = Vector2.ZERO; p.ground = false; q.v = Vector2(14, 0); run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(14, 0), 0.4, {"thread": true}); p.stick = s[1]; var said: Vector2 = p.way_out(s[1]); var was: Vector2 = p.v
		run(T.DT, {"x": s[1].x, "y": s[1].y}); ways[s[0]] = p.v; ok(p.v.distance_to(said) < 1.2, "%s: he flies as it was shown (%s, shown %s)" % [s[0], p.v.snapped(Vector2.ONE), said.snapped(Vector2.ONE)]); if s[0] == "free": ok(p.v.distance_to(was) < 1.2, "stick left alone: the speed he has, nothing else")
	ok(ways.over.y > 14 and absf(ways.over.x) < 8, "up: over it"); ok(ways.on.x > 10 and ways.on.y > 3, "on: with it"); ok(ways.back.x < -10, "back: over it to where it came from"); ok(ways.down.y < 0 and absf(ways.down.x) < 8, "down: off it, to the floor")
	# --- once in a run
	var q = bare(); p.p = Vector2(-3, 4); p.ground = false; q.v = Vector2(14, 0); run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(14, 0), 0.3, {"thread": true}); run(T.DT, {"x": 1.0}); var first: float = p.v.length()
	p.p = q.p + Vector2(-2, -3); p.v = Vector2.ZERO; q.cool = 0; run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(14, 0), 0.3, {"thread": true}); run(T.DT, {"x": 1.0}); ok(p.v.length() < first - 0.5 or p.v.length() < 15.0, "the same run gives its strength once (%.1f, then %.1f)" % [first, p.v.length()])
	q.run = 2; p.p = q.p + Vector2(-2, -3); p.v = Vector2.ZERO; q.cool = 0; run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(14, 0), 0.3, {"thread": true}); run(T.DT, {"x": 1.0}); ok(p.v.length() > 15.0, "the next run gives it again (%.1f)" % p.v.length())
	# --- it stops dead while he hangs on it
	q = bare(); p.p = Vector2(-3, 4); p.ground = false; q.v = Vector2(25, 0); run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(25, 0), 0.4, {"thread": true}); var top := -INF; var turns := 0.0; var a0: float = (p.p - q.p).angle()
	for k in 180: carry(q, Vector2.ZERO, T.DT * 0.5, {"thread": true}); top = maxf(top, p.p.y - q.p.y); turns += angle_difference(a0, (p.p - q.p).angle()); a0 = (p.p - q.p).angle()
	ok(p.a == q and absf(turns) < TAU, "it strikes something: he swings on, but not round it"); ok(is_finite(p.p.x) and p.v.length() <= T.CAP + 0.1, "and nothing explodes")
## the ring goes while he hangs on it, or before the thread is there
func lost() -> void:
	var q = bare(); p.p = Vector2(-3, 4); p.ground = false; q.v = Vector2(14, 0); run(T.DT, {"thread": true, "thread_p": true}); carry(q, Vector2(14, 0), 0.3, {"thread": true}); var v: Vector2 = p.v; q.on = false; run(T.DT, {"thread": true, "x": 1.0})
	ok(p.a == null and p.v.distance_to(v) < 1.5, "the ring is gone: he keeps the speed he had, no more (%s, %s)" % [v.snapped(Vector2.ONE), p.v.snapped(Vector2.ONE)]); run(0.1, {"x": 1.0}); ok(p.v.x > 0, "and he steers again at once")
	q = bare(); p.p = Vector2(-3, 4); p.ground = false; run(T.DT); q.on = false; run(T.DT, {"thread": true, "thread_p": true}); ok(p.a == null, "gone before the thread was there: nothing holds him")
	q = bare(Vector2(6, 8)); w.box(1, 2, 0, 20); p.p = Vector2(-2, 5); p.ground = false; run(T.DT, {"thread": true, "thread_p": true, "x": 1.0}); ok(p.a == null, "a ring behind a wall is not taken")
func king_wrist() -> void:
	hall(); var l = b.limbs[0]; b.tell("sweep", l); ok(not l.ring.wrist or l.ring.run > 0, "it has a number"); run(0.1); ok(l.ring.wrist, "his hand opens its wrist while it draws back"); var r0: int = l.ring.run
	run(b.n("tell_sweep")); while b.st == "sweep" and l.p.x < p.p.x - 9.0: run(T.DT)
	run(0.12, {"jump": true, "jump_p": true}); run(T.DT, {"thread": true, "thread_p": true, "x": -1.0}); ok(p.a == l.ring, "caught as it comes"); run(0.45, {"thread": true})
	ok(hurts() == 0 and p.a == l.ring, "it carries him, unhurt"); ok(p.p.y - T.HY > l.high() - 0.3, "over the hand"); var x0: float = p.p.x; run(0.4, {"thread": true}); ok(p.p.x > x0 + 2.5, "along the hall")
	run(T.DT, {"x": -1.0, "y": 0.4}); ok(p.a == null and p.v.x < -8 and p.v.y > 4, "and he leaves over it, backwards"); run(0.5); ok(hurts() == 0, "nothing follows him at once")
	run(3.0); b.tell("sweep", l); ok(l.ring.run > r0, "the next one is another one")
	# --- the closing hands: the wrist outside is the way over
	hall(); p.p = Vector2(b.mid, b.fy + 8); p.ground = false; b.tell("clap", b.limbs[0]); var u := 0.0; while u < b.n("tell_clap") * 0.75: p.p = Vector2(b.mid, b.fy + 8); p.v = Vector2.ZERO; run(T.DT); u += T.DT
	ok(b.limbs[0].ring.wrist and b.limbs[1].ring.wrist, "both wrists are open"); run(T.DT, {"thread": true, "thread_p": true, "x": 1.0, "y": 1.0}); ok(p.a == b.limbs[1].ring, "the outer wrist"); run(1.0, {"thread": true}, "clap"); ok(got("clap") == 1 and hurts() == 0, "over the hands as they close")
	hall(); b.go("think", 1); run(0.05); ok(not b.limbs.any(func(q): return q.ring.wrist), "at rest nothing is open")
