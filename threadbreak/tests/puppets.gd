extends SceneTree
# godot --headless --path . -s tests/puppets.gd   : the rules of the king's small puppets, on the way and in the hall
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func way(at := Vector2(-530, -36), ease := 1) -> void:
	w = World.new(); w.king = true; w.ease = ease; w.off["plays"] = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at); p.safe = 0.0; seen = []
func hall() -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(w.hall()); p.spawn(Vector2(518, 4)); b.wake(); run(b.n("roar") + 0.05); p.safe = 0.0; seen = []
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hurts(why: String) -> int: return seen.filter(func(e): return e.type == "hurt" and e.why == why).size()
func one(kind := "sword", dx := 4.0) -> Object: w.puppets.groups.clear(); w.puppets.list.clear(); var q = w.puppets.put(kind, p.p.x + dx, p.p.y - T.HY, p.p.x - 30, p.p.x + 30); q.t = 1.0; return q
func _init() -> void:
	way(); run(0.1); ok(w.puppets.list.size() == 1, "the first roof has one")
	way(Vector2(-275, -44)); run(0.1); var fair: int = w.puppets.list.size(); way(Vector2(-275, -44), 0); run(0.1); var calm: int = w.puppets.list.size(); way(Vector2(-275, -44), 2); run(0.1); ok(calm == 3 and fair == 4 and w.puppets.list.size() == 5, "on the ledge: three, four or five")
	way(); var q = one(); ok(run(2.0, {}, "pup_tell") and run(2.0, {}, "hurt"), "a sword warns, then it hurts who stands there"); ok(hurts("puppet") == 1, "with its blade")
	way(); q = one(); run(2.0, {}, "pup_tell"); run(w.puppets.tell_of(q) - 0.10); run(0.5, {"jump": true, "jump_p": true}); ok(hurts("puppet") == 0, "over the blade with a jump")
	way(); q = one(); run(2.0, {}, "pup_go"); while w.puppets.coming(p)[0] > 0.07: run(T.DT)
	run(0.3, {"hit_p": true, "hit": true}); ok(got("guard") == 1 and hurts("puppet") == 0, "HIT on the star meets it"); ok(q.st == "rest" and q.t < 0, "and it stands open for longer")
	way(); q = one(); run(2.0, {}, "pup_tell"); p.p.x = q.p.x - 1.6; run(0.2, {"hit_p": true}); ok(q.st == "hurt", "who hits first stops it")
	for i in 4: run(0.35, {"x": 1.0, "hit_p": true})
	ok(got("pup_ripe") == 1 and got("pup_down") == 0, "a few blows and it hangs in its strings (14.0)"); p.wv.rope.drop(); w.puppets.struck(q, {"id": "hurl", "dmg": 20.0, "stg": 1.0, "heavy": true, "stop": 0.0, "react": "launch"}, Vector2(1, 0), q.p, "body"); run(0.1); ok(got("pup_down") == 1, "and what comes from the thread ends it")
	way(); q = one("drop", 0.0); run(3.0, {}, "pup_go"); run(0.5); ok(hurts("drop") == 1, "one that hangs falls on who stays"); way(); q = one("drop", 0.0); run(3.0, {}, "pup_lock"); run(0.7, {"x": 1.0}); ok(hurts("drop") == 0 and q.st == "lie", "who runs is safe and it lies there")
	way(); q = one("sword", 1.0); q.t = -9; p.p.y += 4.2; p.ground = false; p.v.y = -23.0; run(0.12, {"hit_p": true}); ok(got("pup_ripe") == 1 and q.hp <= 1.0, "its string takes one blow from who falls fast: it hangs limp at once")
	way(); q = one("sword", 1.0); q.t = -9; p.p.y += 2.3; p.ground = false; p.v.y = 3.0; run(0.12, {"hit_p": true}); ok(q.hp < 8, "or nearly, from who hardly moves (%.0f left)" % q.hp)
	way(); q = one("sword", 2.0); q.t = -9; var r = w.puppets.put("sword", p.p.x + 5.5, -36, p.p.x - 30, p.p.x + 30); r.t = -9; w.puppets._throw(q, Vector2(1, 0), q.p); run(0.6); ok(got("pup_down") == 2 and got("bowl") >= 1, "one that flies takes the next one with it")
	way(); p.hearts = 2; w.puppets.groups[0].awake = false; run(0.1); for z in w.puppets.list: w.puppets._throw(z, Vector2(1, 0), z.p)
	ok(p.hearts == 3 and got("cleared") + w.events.filter(func(e): return e.type == "cleared").size() == 1, "a place cleared gives a heart back"); run(2.0); w.again(0); run(0.1); ok(w.puppets.list.size() == 1, "who starts again meets it again")
	way(Vector2(-275, -44)); var most := 0; for i in 900: run(T.DT); most = maxi(most, w.puppets.list.filter(func(z): return z.st in ["tell", "cut", "fall"]).size())
	ok(most == 1, "never two at once"); way(Vector2(9.4, -60)); w.puppets.groups.clear(); q = w.puppets.put("sword", 13.0, -60, 5, 28); q.t = -99; run(3.2); ok(got("pup_down") == 1, "the press does not look who stands there")
	# --- in the hall
	hall(); b.called = 99; b.go("think"); run(3.0, {}, "called"); ok(w.puppets.list.size() == 2, "the king lets two down"); run(1.2); ok(w.puppets.list.all(func(z): return absf(z.p.x - p.p.x) > 3.0), "beside him, not on him")
	hall(); var hp: float = b.hp; q = one("sword", 2.0); q.t = -9; w.puppets._throw(q, Vector2(1, 0), q.p); run(1.4, {}, "bowl"); ok(b.hp < hp - 20 and b.stg > 10, "one that flies hits the king (%.0f)" % (hp - b.hp))
	hall(); q = one("sword", 3.0); b.tell("slam", b.limbs[1]); var bad := 0; for i in 100: run(T.DT); bad += int(q.st in ["tell", "cut"] and b.st == "tell_slam")
	ok(bad == 0, "none starts while the king aims"); hall(); q = one("sword", 6.0); q.t = -99; b.tell("sweep", b.limbs[0]); run(2.6); ok(got("pup_down") == 1, "his own hand sweeps them away")
	hall(); one("sword", 9.0); b.limbs[0].hp = 1; b._cut(b.limbs[0]); run(1.5); ok(w.puppets.list.is_empty(), "a rope cut: his small ones fall")
	hall(); var f0: float = b.n("tell_slam"); w.ease = 0; var f1: float = b.n("tell_slam"); w.ease = 2; ok(f1 > f0 and b.n("tell_slam") < f0, "calm gives time, fierce takes it")
	print("puppets: %d of %d passed" % [n - fails, n]); quit(int(fails > 0))
