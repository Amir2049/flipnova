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
	var only := OS.get_cmdline_user_args(); for k in ["wrist", "lost", "king_wrist", "branch", "chain", "relay", "shield", "cyclone", "lift", "director", "stage", "replay", "leaves"]: if only.is_empty() or k in only: print("-- ", k); call(k)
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
## one of his on the bare floor
func foe(kind: String, x: float, y := 0.0) -> Object: w.puppets.on = true; w.me = p; var z = w.puppets.put(kind, x, y, x - 30, x + 30); p.safe = 0.0; return z
func swing_at(z, d: Vector2, how := {}) -> void: p.hit_dir = d; seen = []; p._begin(how.get("id", "air"), d); run(0.3, how.get("o", {}))
## a blow on one of them is a way on: neutral it flies, up it goes with him, down he bounces off
func branch() -> void:
	bare(Vector2(50, 40), false); var z = foe("sword", 1.6); p.p = Vector2(0, 1.4); p.ground = false; swing_at(z, Vector2(0.4, 1).normalized(), {"id": "rise", "o": {"y": 1.0}})
	ok(z.st == "air" and z.p.y > 1.8, "up: it goes up (%.1f, %s)" % [z.p.y, z.st]); ok(p.p.y > 2.5, "and he with it (%.1f)" % p.p.y)
	bare(Vector2(50, 40), false); z = foe("shield", 1.6); z.face = 1.0; p.p = Vector2(0, 1.4); p.ground = false; var y0: float = z.p.y; swing_at(z, Vector2(0.4, 1).normalized(), {"id": "rise", "o": {"y": 1.0}})
	ok(z.st != "air" and z.p.y < y0 + 0.2 and p.v.y > 5 and p.p.y > 2.6, "the heavy one stays where it is and throws him instead (%.1f, %.0f m/s)" % [p.p.y, p.v.y])
	bare(Vector2(50, 40), false); z = foe("sword", 0.3); p.p = Vector2(0, 3.4); p.v = Vector2(0, -5); p.ground = false; swing_at(z, Vector2.DOWN, {"id": "bounce", "o": {"y": -1.0}}); ok(got("pup_hit") == 1 and p.v.y > 0, "down: off it"); ok(p.p.y > 2.4, "and up again (%.1f)" % p.p.y)
	bare(Vector2(50, 40), false); w.box(1.2, 1.4, 0, 6); z = foe("sword", 2.3); p.p = Vector2(0.6, 1.0); swing_at(z, Vector2.RIGHT); ok(got("pup_hit") == 0, "not through a wall")
## the dash in the air comes back for something new, twice at the most, until he stands again
func chain() -> void:
	bare(Vector2(50, 40), false); var q := []; for i in 4: q.append(foe("shield", 100.0 + i * 5)); for z in q: z.hp = 900.0; z.face = 1.0
	p.ground = false; p.p = Vector2(0, 30); var back := []
	for i in 4: p.dash_ok = false; p.free_dash = false; p.p = q[i].p + Vector2(-1.4, 0.6); p.v = Vector2.ZERO; p._calm(); p.rise_ok = false; swing_at(q[i], Vector2.RIGHT); back.append(p.dash_ok); p.ground = false; p.p.y = 30
	ok(back == [true, true, false, false], "something new gives it back, two times: %s" % str(back)); ok(got("refund") <= 1, "it says so")
	p.p = Vector2(0, 0.73); p.v = Vector2(0, -3); run(0.2); ok(p.ground and p.refunds == 0, "on the floor the count begins again")
	p.ground = false; for i in 2: q[0].st = "open"; q[0].t = 0.0; p.dash_ok = false; p.p = q[0].p + Vector2(-1.4, 0.6); p.v = Vector2.ZERO; p._calm(); swing_at(q[0], Vector2.RIGHT); back[i] = p.dash_ok; p.ground = false; p.p.y = 30
	ok(back[0] and not back[1], "the same one twice gives it once")
	var g = w.anchor(0, 36); p.p = Vector2(0, 30); p.dash_ok = false; p._catch(g); ok(p.dash_ok, "a ring that stands still always does")
## the hanging one: its string is something to catch; when it is gone the ring stays a while
func relay() -> void:
	bare(Vector2(50, 40), false); var z = foe("hang", 6.0, 0.0); run(0.3); var r = z.ring; ok(r != null and r.on and not r.boss and r.p.y > z.p.y + 2.0, "over its head there is a ring"); var x0: float = z.p.x; var most := 0.0; for i in 40: run(0.1); most = maxf(most, absf(z.p.x - 6.0))
	ok(most > 1.5 and most < 5.0, "it swings, always the same way (%.1f m)" % most); ok(hurts() == 0, "and does nothing to him")
	p.p = z.p + Vector2(-1.5, 0.2); p.ground = false; p.hit_dir = Vector2.RIGHT; z.hp = 1.0; p._begin("air", Vector2.RIGHT); run(0.25); ok(not z.up(), "one blow"); ok(r.on, "its ring stays"); ok(not w.puppets.targets().any(func(t): return t.what == z), "but nobody aims at it any more")
	run(w.puppets.N.stays + 0.3); ok(not r.on, "for a while")
	bare(Vector2(50, 40), false); z = foe("hang", 6.0, 0.0); run(0.2); p.p = z.ring.p + Vector2(-4, -3); p.ground = false; run(T.DT, {"thread": true, "thread_p": true, "x": 1.0}); ok(p.a == z.ring, "caught"); w.puppets.clear(); run(T.DT * 3, {"thread": true}); ok(p.a == null and p.v.length() <= T.CAP, "everybody gone at once: he flies on")
## the one with the shield: not from the front
func shield() -> void:
	bare(Vector2(50, 40), false); var z = foe("shield", 2.0); z.face = -1.0; var h: float = z.hp; p.p = Vector2(0, 0.73); p.ground = true; swing_at(z, Vector2.RIGHT, {"id": "lash"}); ok(z.hp == h and got("pup_block") == 1, "a light blow from the front does nothing"); ok(p.v.x <= 0.5, "he is pushed off")
	z.face = 1.0; swing_at(z, Vector2.RIGHT, {"id": "lash"}); ok(z.hp < h, "from behind it does"); h = z.hp
	z.face = -1.0; z.st = "wait"; p.p = z.p + Vector2(-0.2, 2.6); p.ground = false; swing_at(z, Vector2.DOWN, {"id": "bounce", "o": {"y": -1.0}}); ok(z.hp < h, "from above too"); h = z.hp
	bare(Vector2(50, 40), false); z = foe("shield", 2.0); z.face = -1.0; p.p = Vector2(0, 0.73); p.ground = true; p._begin("heavy", Vector2.RIGHT); p.power = 1.0; seen = []; run(0.5); ok(z.st in ["open", "fly", "gone"], "a heavy one breaks its guard (%s)" % z.st)
	bare(Vector2(50, 40), false); z = foe("shield", 4.0); p.p = Vector2(1, 0.73); p.ground = true; ok(run(4.0, {}, "pup_tell"), "it warns"); ok(run(2.0, {}, "hurt"), "and pushes who stands there")
## THREAD CYCLONE: fast, taut, along the way he flies
func hang(speed: float, at := -0.5) -> Object: var q = bare(Vector2(0, 12), false); p.a = q; p.length = 7.0; p.want = 7.0; p.p = q.p + Vector2(sin(at), -cos(at)) * 7.0; p.v = Vector2(cos(at), sin(at)) * speed; p.ground = false; p.taut = true; return q
func cyclone() -> void:
	hang(18.0); var z = foe("sword", 2.6, 3.4); z.hp = 200.0; run(T.DT, {"thread": true, "x": 1.0, "hit_p": true}); ok(p.id == "cyclone", "taut, fast, forwards: the cyclone (%s)" % p.id); run(0.45, {"thread": true, "x": 1.0}); ok(got("pup_hit") == 1, "once in a pass"); ok(p.a != null, "he stays on the thread")
	hang(18.0); z = foe("sword", -6.9, 7.0); z.hp = 200.0; run(T.DT, {"thread": true, "x": 1.0, "hit_p": true}); run(0.4, {"thread": true, "x": 1.0}); ok(got("pup_hit") == 0, "what is behind him is not struck: it is an arc, not a circle")
	hang(18.0); run(T.DT, {"thread": true, "hit_p": true}); ok(p.id == "orbit", "stick left alone: the ordinary one"); hang(6.0); run(T.DT, {"thread": true, "x": 1.0, "hit_p": true}); ok(p.id == "orbit", "too slow: the ordinary one")
	hang(18.0); run(T.DT, {"thread": true, "x": 1.0, "hit_p": true}); run(0.1, {"thread": true, "x": 1.0}); run(T.DT, {"x": 1.0}); ok(p.a == null, "and he can let go in the middle of it")
	hang(18.0); run(T.DT, {"thread": true, "x": 1.0, "hit": true, "hit_p": true}); var k := 0; for i in 60: run(T.DT, {"thread": true, "x": 1.0, "hit": true}); k += int(p.id == "cyclone" and p.hit_t < 0.01)
	ok(k <= 1, "holding the button does not do it again")
## somebody at the drum
func lift() -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(18); w.puppets.build(); var l = w.stage.lifts[0]; p.spawn(Vector2(l.drum.position.x - 5.0, 4)); p.numb = true; seen = []; run(0.2); var z = w.puppets.alive().filter(func(q): return q.kind == "hand"); ok(z.size() == 1 and l.hand == z[0], "a stagehand stands at the drum"); 
	var went := {}; for i in 100: run(0.1); went[l.st] = true
	ok(went.size() == 4, "it turns it all the time: up and down (%s)" % str(went.keys())); ok(not l.ours, "it is not his yet"); for q in w.puppets.list: if q.kind != "hand": q.hp = 0.1; w.puppets.struck(q, {"id": "x", "dmg": 9.0, "heavy": true, "stop": 0.0}, Vector2.RIGHT, q.p, "body")
	p.p = Vector2(l.drum.get_center().x - 1.6, 4.73); p.ground = true; p.face = 1.0; swing_at(null, Vector2.RIGHT, {"id": "lash"}); ok(l.ours, "struck, it is his"); w.puppets.clear(); run(5.0); ok(l.st == "low", "it waits at the bottom"); p.p = Vector2(l.s.r.get_center().x, 4.73); p.v = Vector2.ZERO; var top := 0.0; for i in 50: run(0.1); top = maxf(top, p.p.y)
	ok(top > 18.5, "he steps on it, it takes him up (%.1f)" % top)
## one list for everybody who hurts
func director() -> void:
	bare(); w.puppets.on = true; w.me = p; var d = w.director; var a := RefCounted.new(); var c := RefCounted.new(); var e := RefCounted.new()
	ok(not d.ask(a, "cut", Rect2(3, 0, 2, 2)) and d.used() == 0, "whoever asks waits for the answer"); d.tick(T.DT); ok(d.ask(a, "cut") and d.used() == 1, "a light blow takes one token")
	d.ask(c, "slam", Rect2(-9, 0, 3, 3)); d.tick(T.DT); ok(not d.has(c), "a great one does not begin while a light one is on its way"); d.ask(e, "bash", Rect2(6, 0, 2, 2)); d.tick(T.DT); ok(d.has(e) and d.used() == 2, "a second light one may")
	d.done(a); d.done(e); d.ask(c, "slam"); d.tick(T.DT); ok(d.has(c) and d.used() == 2, "given back: the great one goes"); d.ask(a, "cut"); d.tick(T.DT); ok(d.used() <= 2 and not d.has(a), "never more than two"); d.clear(); ok(d.used() == 0, "a new start gives everything back")
	for z in 200: d.ask(a, "cut", Rect2(-20, 0, 1, 1)); d.tick(T.DT); if d.has(a): d.done(a)
	var got_ := false; d.log.clear(); for z in 480:      # one who asks again and again, and one who waits
		d.ask(a, "cut", Rect2(-20, 0, 1, 1)); d.ask(c, "slam", Rect2(-20, 0, 1, 1)); d.tick(T.DT); if d.has(a) and z % 20 == 0: d.done(a)
		got_ = got_ or d.has(c)
	ok(got_, "nobody waits for ever"); d.clear()
	var all := Rect2(-9, -1, 18, 9); d.ask(a, "slam", all); d.tick(T.DT); ok(not d.has(a), "what would leave no place to be is not given"); d.ask(a, "slam", Rect2(-1.5, 0, 3, 3)); d.tick(T.DT); ok(d.has(a), "beside it there is room: it may")
	d.clear(); ok(not d.seen(Vector2(40, 1)) and d.seen(Vector2(8, 1)), "whoever is not in the picture does not begin")
	var q = foe("sword", 4.0); for z in 900: p.numb = true; run(T.DT); if d.has(q): break
	var h: bool = d.has(q); q.hp = 1.0; swing_at(q, Vector2(1, 0), {"id": "heavy"}); q.st = "fly"; run(0.3); ok(h and not d.has(q), "one who is thrown while he warns gives his token back")
	# a whole fight with his small ones: never over two, nothing left behind
	hall(); w.puppets.on = true; w.ease = 2; var most := 0; var left := 0; var Pi = load("res://sim/pilot_king.gd").new(); Pi.w = w; Pi.pl = p; Pi.b = b; Pi.style = "mix"; for z in int(40 / T.DT):
		p.tick(Pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); w.events.clear(); most = maxi(most, w.director.used()); if p.dead: b.reset(b.phase); w.again(w.hall()); p.spawn(Vector2(w.ARENA.position.x + 30, w.ARENA.position.y)); left = maxi(left, w.director.used())
	ok(most <= 2 and left == 0, "forty seconds against him and them: at most %d at once, %d left after a new start" % [most, left])
## backstage: every place can be begun again, and the king is given back
func stage() -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); var bad := []
	for k in range(14, w.checks.size()): w.again(k); p.spawn(w.checks[k]); run(0.5); if p.dead or not p.ground or w.director.used() > 0 and k < 19: bad.append(k)
	ok(bad.is_empty(), "every lamp behind the stage is a place to stand %s" % str(bad))
	w.again(19); p.spawn(w.checks[19]); p.numb = true; run(6.0, {"x": 1.0}); ok(b.guest and w.stage.fall.st == "down", "on the trapdoor: it goes down and he reaches in"); w.again(19); p.spawn(w.checks[19]); ok(not b.guest and w.stage.fall.st == "up" and w.director.used() == 0 and absf(w.stage.fall.s.r.end.y - 18.0) < 0.01, "begun again while it falls: up there, he is gone, no token is lost")
	var one := ""; for r in 12:      # again and again: always the same
		w.again(19); p.spawn(w.checks[19]); p.numb = true; run(3.0 + 0.4 * r, {"x": 1.0 if r % 2 else 0.4}); w.again(16); p.spawn(w.checks[16]); w.puppets.beat = 0.0; run(0.2); var s := "%d %d %d %d %.2f" % [w.solids.size(), w.anchors.size(), w.ties.lines.size(), w.puppets.list.size(), p.p.y]; if one == "": one = s
		if s != one: one = "changed: " + s
	ok(not one.begins_with("changed"), "twelve new starts leave the same place behind (%s)" % one)
	w.again(18); p.spawn(w.checks[18]); p.numb = true; var hi := 0.0; for z in 14: run(1.0); hi = maxf(hi, w.stage.lifts[0].s.r.end.y)
	ok(hi > 17.9 and not w.stage.lifts[0].ours, "the lift goes by itself: nobody has to find the winch"); hall(); w.stage.hall.t = 0.0
	# in his hall he pulls the scenery
	var P: Array = w.stage.plates; var y0: float = P[1].r.end.y; w.stage.pull(); ok(got("pull") == 0 and w.stage.hall.st == "tell", "he takes the rope: a warning first"); run(0.3); ok(absf(P[1].r.end.y - y0) < 0.01, "nothing moves yet"); run(3.0); var y1: float = P[1].r.end.y; ok(y1 > y0 + 3.5 and absf(P[0].r.end.y - y0) < 0.01, "the two in the middle go up (%.1f m), the others stay" % (y1 - y0)); w.stage.struck(w.stage.hall, {}, Vector2.RIGHT, Vector2.ZERO, "drum"); run(3.0); ok(absf(P[1].r.end.y - y0) < 0.01, "the winch is struck: they come back")
	w.stage.pull(); w.stage.struck(w.stage.hall, {}, Vector2.RIGHT, Vector2.ZERO, "drum"); run(2.0); ok(absf(P[1].r.end.y - y0) < 0.01, "struck in time: nothing goes up"); w.stage.pull(); run(2.0); w.again(w.hall()); ok(absf(P[1].r.end.y - y0) < 0.01 and w.stage.hall.st == "low", "a new start puts them back")
## the same buttons, drawn 30, 60, 120 or unevenly often: the rules run at 120 steps a second, so everything has to be the same to the last digit
func replay() -> void:
	var out := []; for how in ["30", "60", "120", "uneven"]:
		w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(14); p.spawn(w.checks[14]); var Pi = load("res://sim/pilot.gd").new(); Pi.w = w; Pi.pl = p; Pi.rings = true
		var rng := RandomNumberGenerator.new(); rng.seed = 3; var acc := 0.0; var line := []; var steps := 0
		while steps < 3600:
			acc += {"30": 1 / 30.0, "60": 1 / 60.0, "120": 1 / 120.0}.get(how, rng.randf_range(0.004, 0.05))
			while acc >= T.DT - 1e-9 and steps < 3600:
				acc -= T.DT; steps += 1; p.tick(Pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); for e in w.events: if e.type in ["wrist", "pup_hit", "refund", "hurt", "let_go"]: line.append(e.type)
				w.events.clear()
		out.append([str(line), p.p])
	ok(out.all(func(q): return q[0] == out[0][0] and q[1] == out[0][1]), "thirty seconds of the way: %d things happened, he stands at %.3f, %.3f however often it is drawn" % [out[0][0].split(",").size(), out[0][1].x, out[0][1].y])
## when the king draws his hand back out of the way, everything that is not his stays: his small ones, the threads the player tied
func leaves() -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(19); p.spawn(w.checks[19]); p.numb = true; run(4.0, {"x": 1.0}); ok(b.guest, "he reaches in")
	var z = w.puppets.put("sword", p.p.x + 6.0, w.stage.fall.s.r.end.y, p.p.x - 9, p.p.x + 9); w.trap = {"x": p.p.x - 5.0, "y": 1.0, "t": 60.0}; var n0: int = w.ties.things.size(); b.dismiss(); run(2.0); ok(not b.guest, "he is gone"); ok(z in w.puppets.list, "his puppet is still there"); ok(not w.trap.is_empty(), "the string the player laid is still there"); ok(b.st == "sleep" and b.limbs.all(func(l): return not l.limp) and w.ties.things.size() == n0 and w.director.used() <= 1, "he himself is as before the hall")
