extends SceneTree
# godot --headless --path . -s tests/stays.gd   : HIS ROPES ON THE WAY (sim/stays.gd). Cut by a blow or by flying through; his puppets fall; he is flung to a place where he can stand; the king is weaker for it
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var b
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(at := Vector2(-650, -36)) -> void: w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at); p.safe = 0.0; seen = []
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func beside(q, back := 1.4) -> void: fresh(Vector2(q.x - back, q.y0)); p.face = 1.0; run(0.05); seen = []
func one() -> Object: var q = w.puppets.put("sword", p.p.x + 1.0, p.p.y - T.HY, p.p.x - 30, p.p.x + 30); q.t = -99.0; return q
func _init() -> void:
	fresh(); var L: Array = w.stays.list; ok(L.size() == 7, "seven on the way (%d), with his three that is ten" % L.size()); ok(w.stays.n() == 0, "none is cut at first")
	ok(L[0].x + 650.0 < 55.0, "the first is a few seconds' run from where the climb ends")
	for i in L.size() - 1: ok(L[i + 1].x > L[i].x, "one after the other %d" % i)
	for i in L.size():      # from standing beside it, with one press, and no hand on anything afterwards: he comes down where he can stand
		var q = L[i]; beside(q); if q.x > -190 and q.x < -60: w.j.again(8); w.j.t = 4.0; w.j.arrived = false
		if q.x > -60: w.j.again(10)
		run(0.4, {"hit_p": true, "hit": true}, "stay"); ok(got("stay") == 1 and w.stays.list[i].cut, "rope %d: one blow cuts it (%s)" % [i, p.mind.now.say + " " + p.id])
		var top: float = p.p.y; var v0: float = p.v.x; var u := 0.0
		while u < 3.0 and not (p.ground and u > 0.15): run(T.DT); u += T.DT; top = maxf(top, p.p.y)
		ok(p.ground and absf(p.p.x - q.to.x) < 2.0 and absf(p.p.y - T.HY - q.to.y) < 0.3, "  he comes down at %.1f,%.1f, meant %.1f,%.1f after %.2f s (v %.1f, %.1f m high)" % [p.p.x, p.p.y - T.HY, q.to.x, q.to.y, u, v0, top - q.y0]); ok(got("hurt") == 0 and got("held") == 0, "  unhurt")
		fresh(Vector2(q.x - 1.4, q.y0)); if q.x > -190 and q.x < -60: w.j.again(8); w.j.t = 4.0
		if q.x > -60: w.j.again(10)
		p.face = 1.0; run(0.05); seen = []; run(0.4, {"hit_p": true, "hit": true}, "stay"); u = 0.0
		while u < 3.0 and not (p.ground and u > 0.15): run(T.DT, {"x": 1.0}); u += T.DT
		ok(p.ground and got("held") == 0 and absf(p.p.y - T.HY - q.to.y) < 0.3, "  and with the thumb held forward: %.1f,%.1f" % [p.p.x, p.p.y - T.HY])
	fresh(Vector2(L[0].x - 5, L[0].y0)); run(1.0, {"x": 1.0}); ok(got("stay") == 0 and p.p.x > L[0].x, "who only runs through it leaves it whole")
	fresh(Vector2(L[1].x - 4, L[1].y0 + 3)); p.p.y = L[1].y0 + 3; p.v = Vector2(13, 6); p.ground = false; run(0.6, {"x": 1.0}, "stay"); ok(got("stay") == 1 and p.speed() > 20.0, "who flies through it at the speed of a swing (14.3) cuts it and leaves with %.1f" % p.speed())
	fresh(Vector2(L[2].x - 1.4, L[2].y0)); var near: Array = w.props.WHO[2][3]; run(0.4, {"hit_p": true, "hit": true}, "stay"); run(0.6); ok(got("pup_down") + got("pup_ripe") >= near.size() and w.puppets.alive().all(func(q): return q.ripe > 3.0 or q.p.x > L[2].x), "all %d guards of that rope come down with it and hang there limp" % near.size())
	seen = []; run(2.0); w.puppets.again(-460.0); run(1.0); ok(w.puppets.alive().all(func(q): return q.p.x > L[2].x), "and they stay down when he starts again")
	w.again(0); ok(w.stays.n() == 1, "what is cut stays cut when he starts again")
	fresh(); var whole: float = b.limbs[0].HP; w.stays.mask(127); ok(w.stays.n() == 7 and w.stays.mask_of() == 127, "what was cut before can be set"); b.wake(); ok(b.limbs[0].hp < whole * 0.82 and b.limbs[0].hp > whole * 0.75 and absf(b.limbs[0].hp - b.limbs[0].HP) < 0.01, "seven cut: his ropes hold %.0f %%" % (100.0 * b.limbs[0].hp / whole))
	fresh(); b.wake(); ok(absf(b.limbs[0].hp - whole) < 0.01, "none cut: the king as he was")
	fresh(); var nx = w.stays.next(p.p.x); ok(nx == w.stays.list[0], "the next one from here"); w.stays.list[0].cut = true; ok(w.stays.next(p.p.x) == w.stays.list[1], "and when it is cut, the one behind it"); ok(w.stays.next(9999.0) == null, "beyond the last there is none")
	# what the review of 5.1 found
	fresh(Vector2(w.stays.list[2].x - 1.4, w.stays.list[2].y0)); run(0.4, {"hit_p": true, "hit": true}, "stay"); var kept: int = w.stays.mask_of(); w.puppets.build(false); w.stays.mask(kept); w.again(5); run(2.0); ok(w.puppets.alive().filter(func(q): return q.p.x < -384.0).is_empty(), "GO ON: who fell with his rope does not stand there again")
	fresh(Vector2(w.stays.list[0].x - 1.4, w.stays.list[0].y0)); run(0.4, {"hit_p": true, "hit": true}, "stay"); run(0.2); ok(p.flung > 0.5, "a rope takes him along"); p.v.x = 0.0; run(0.25, {"x": -1.0}); ok(p.v.x < -1.0, "stopped by a wall the thumb moves him again (%.1f)" % p.v.x)
	fresh(Vector2(w.stays.list[0].x - 1.4, w.stays.list[0].y0)); run(0.4, {"hit_p": true, "hit": true}, "stay"); run(0.2); var an = w.anchor(p.p.x + 2, p.p.y + 3); p._catch(an); ok(p.flung == 0.0, "a ring ends the flight of the rope")
	fresh(Vector2(w.stays.list[0].x - 1.4, w.stays.list[0].y0)); run(0.4, {"hit_p": true, "hit": true}, "stay"); run(0.2); run(0.05, {"x": 1.0, "dash_p": true}); ok(p.flung == 0.0, "a dash ends it too")
	fresh(Vector2(w.stays.list[2].x - 3.0, w.stays.list[2].y0)); run(0.05); p.face = 1.0; var th = one(); for q in w.puppets.list.duplicate(): if q != th: w.puppets.list.erase(q)
	ok(absf(p.wv._toward(th).y) < 0.5, "thrown without pointing he does not fly up the rope (%.2f)" % p.wv._toward(th).y)
	# somebody whirled round on the thread, and his own puppet, reach the rope too (until 5.1 this stopped the whole blow with an error)
	fresh(Vector2(w.stays.list[2].x - 1.6, w.stays.list[2].y0)); run(0.05); p.face = 1.0; var mine = one(); p.wv.q = mine; p.wv.t = 1.0; p.wv.from = p.p; for i in 120: if not w.stays.list[2].cut: p.wv._whirl(T.DT)
	ok(w.stays.list[2].cut, "whirled round on the thread he cuts the rope"); p.wv.q = null; w.events = []
	fresh(Vector2(w.stays.list[2].x - 1.6, w.stays.list[2].y0)); run(0.05); mine = one(); p.wv.mate = mine; mine.p = Vector2(w.stays.list[2].x - 0.6, w.stays.list[2].y0 + 1.5); p.wv._echo("lash", Vector2.RIGHT); ok(w.stays.list[2].cut, "his own puppet cuts it too"); p.wv.mate = null
	print("%d of %d passed" % [n - fails, n]); quit(mini(fails, 1))
