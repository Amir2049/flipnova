extends SceneTree
# godot --headless --path . -s tests/parts.gd   : the rules of 2.1: the beast comes apart, the last blow is chosen, the overdrive charge, the great gear, UNBOUND, chains with a memory, switches to turn a system off
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Ties := preload("res://sim/ties.gd"); const Parts := preload("res://sim/parts.gd")
var fails := 0; var n := 0
func ok(c: bool, s: String) -> void:
	n += 1; if not c: fails += 1
	print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false, "hit": false}; i.merge(o, true); return i
func hall(at := -5.0, st := "still") -> Array: var w := World.new(); w.build(); var p := Player.new(); p.w = w; w.me = p; var b := Boss.new(); b.setup(w, p, 1); b.x = 195.0; b.px = 195.0; b.on = true; b.horn.on = true; b.st = st; p.spawn(Vector2(195.0 + at, 4)); p.safe = 0; b.face = -1.0; b._touch(T.DT); return [w, p, b]
func go(g: Array, i: Dictionary, s := 1) -> void:
	for k in s: g[1].tick(i, T.DT); g[2].tick(T.DT); g[0].tick(T.DT); i.jump_p = false; i.hit_p = false; i.thread_p = false; i.dash_p = false
func heard(g: Array, type: String) -> Array: return g[0].events.filter(func(e): return e.type == type)
func blow(id := "lash", dmg := 10.0, o := {}) -> Dictionary: var q := {"id": id, "dmg": dmg, "stg": 5.0, "most": 999.0, "heavy": K.A[id].has("heavy"), "power": 0.0, "fresh": true, "fast": false, "stop": 0.0}; q.merge(o, true); return q
## a blow that lands at a place of the beast, seen from its own front (x) and floor (y)
func at(b, x: float, y: float) -> Vector2: return Vector2(b.x + b.face * x, b.y + y)
func land(g: Array, x: float, y: float, o := {}) -> void: var b = g[2]; var p: Vector2 = at(b, x, y); g[1].p = Vector2(p.x + b.face * signf(x) * 0.8, p.y); b.struck("body", o if not o.is_empty() else blow(), Vector2.LEFT, p)
func _init() -> void:
	places(); states(); consequences(); pulled(); things(); finishers(); overdrive(); gear(); unbound(); chains(); switches(); again()
	print("parts: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)

func places() -> void:
	var g := hall(); var b = g[2]; var got := {}
	for q in [[2.7, 0.7, "wheel_f"], [2.7, 3.0, "horns"], [1.6, 3.7, "gun"], [-0.8, 3.7, "armour"], [-2.7, 3.0, "pipes"], [-2.7, 0.7, "wheel_b"]]: got[q[2]] = b.parts.where(at(b, q[0], q[1]))
	ok(got.keys().all(func(k): return got[k] == k), "where a blow lands says what it breaks: %s" % str(got))
	b.face = 1.0; ok(b.parts.where(at(b, 2.7, 3.0)) == "horns" and b.parts.where(at(b, -2.7, 0.7)) == "wheel_b", "whichever way it looks")
	ok(Parts.ALL.keys().all(func(k): return Parts.ALL[k].hp > 0), "every part can be worn down")

func states() -> void:
	var g := hall(); var b = g[2]; var hp: float = Parts.ALL.wheel_b.hp; var seen := []
	for k in 40: b.stg = 0; land(g, -2.7, 0.7, blow("lash", hp / 10.0)); if seen.is_empty() or seen[-1] != b.parts.st("wheel_b"): seen.append(b.parts.st("wheel_b"))
	ok(seen == [Parts.WHOLE, Parts.HURT, Parts.LOOSE], "worn step by step, and light blows alone never take it off: %s" % str(seen))
	ok(heard(g, "part").map(func(e): return e.st) == [Parts.HURT, Parts.LOOSE], "each step is told once")
	b.hp = 1200; b.stg = 0; land(g, -2.7, 0.7, blow("heavy", 20)); ok(b.parts.off("wheel_b") and heard(g, "part_off").size() == 1, "a heavy one takes a loose part off"); ok(1200 - b.hp > 30, "and it costs it more than the blow itself")
	var h: float = b.hp; land(g, -2.7, 0.7, blow("heavy", 20)); ok(heard(g, "part_off").size() == 1 and b.hp < h, "off is off; the body behind it can still be hit")
	g = hall(); b = g[2]; b.parts.wear("horns", 60.0, true); ok(not b.parts.off("horns"), "a strong blow does not tear off what is not loose")
	# a parry breaks the horns, a trap the front wheel, a charge into the wall a little of both
	g = hall(); b = g[2]; for k in 6: b.stg = 0; b.st = "gore"; b.guarded("gore")
	ok(b.parts.off("horns"), "parrying the horns again and again breaks them off")
	g = hall(); b = g[2]; for k in 6: b.stg = 0; b.st = "charge"; b.vx = -15; b._fell(at(b, 2.7, 0.4))
	ok(b.parts.off("wheel_f"), "falling over threads takes the front wheel off")

func off(g: Array, k: String) -> void: g[2].parts.wear(k, 999.0, false); g[2].parts.tear(k, "test"); g[2]._go("think"); g[2].stg = 0
func top_speed(b) -> Array:
	b.st = "charge"; b.t = 0; b.x = b.w.ARENA.end.x - 3; b.face = -1.0; b.vx = 0; b.feint = false; b.over = false; var x0: float = b.x; var v := 0.0; var t := 0.0
	for k in 110:
		b.tick(T.DT); v = maxf(v, absf(b.vx)); if absf(b.x - x0) < 8.0: t += T.DT
	return [v, t]
func consequences() -> void:
	var g := hall(-20); var whole := top_speed(g[2]); g = hall(-20); off(g, "wheel_b"); var lame := top_speed(g[2])
	ok(lame[0] < whole[0] * 0.9 and lame[1] > whole[1] * 1.15, "without a rear wheel it is slower: %s instead of %s" % [str(lame.map(func(x): return snappedf(x, 0.01))), str(whole.map(func(x): return snappedf(x, 0.01)))])
	g = hall(); var r0: float = g[2].gore().size.x; off(g, "horns"); ok(g[2].gore().size.x < r0 - 0.7, "without horns it reaches less far (%.1f instead of %.1f m)" % [g[2].gore().size.x, r0])
	g = hall(-12); g[2].phase = 2; g[1].safe = 99; off(g, "gun"); var spat := 0; for k in 300: g[2].air_t = 9; g[2]._choose(); spat += int(g[2].st == "tell_bolt")
	ok(spat == 0, "without its gun it never spits")
	g = hall(-12); g[2].phase = 1; off(g, "wheel_f"); var turned := 0; for k in 300: g[2].x = 212; g[2]._choose(); turned += int(g[2].feint)
	ok(turned == 0, "without a front wheel it cannot brake and turn")
	var d := []
	for bare in [false, true]:
		g = hall(); if bare: off(g, "armour")
		g[2].st = "still"; g[1].p = Vector2(198.6, 8); var h: float = g[2].hp; g[2].struck("core", blow("air", 20), Vector2.DOWN, at(g[2], -1.3, 3.7)); d.append(h - g[2].hp)
	ok(d[1] > d[0] * 1.2, "without its armour the engine lies bare: %.0f instead of %.0f" % [d[1], d[0]])
	# broken pipes blow steam: said first, then a column that carries him up and hurts nobody
	g = hall(); off(g, "pipes"); g[1].safe = 0; var up := 0.0; g[2].st = "still"
	for k in 900: g[1].p = Vector2(g[2].steam().get_center().x, g[2].y + 4.6); g[1].v = Vector2.ZERO; g[1].ground = false; g[2].st = "still"; g[2].tick(T.DT); g[0].tick(T.DT); up = maxf(up, g[1].v.y)
	var tell := heard(g, "steam_tell"); var on := heard(g, "steam"); ok(tell.size() > 0 and on.size() > 0 and on[0].t - tell[0].t > 0.5, "steam: said %.1f s before" % (on[0].t - tell[0].t if on.size() else -1.0)); ok(up > 12 and g[1].hearts == T.HEARTS, "it throws him up (%.0f m/s) and does not hurt" % up)
	# everything off: still a beast that can be beaten, and that still fights
	g = hall(); for k in Parts.ALL: off(g, k)
	var did := {}; g[1].safe = 99; for k in 200: g[2].phase = 2; g[2].x = 195; g[2]._choose(); did[g[2].st] = true
	ok(did.size() >= 2 and not g[2].targets().is_empty(), "with everything off it still fights (%s) and can still be hit" % str(did.keys()))

func pulled() -> void:
	# a thread on a loose part: the winch or its own charge takes it off, and it hangs on the thread then
	for q in [["armour", 174.0], ["wheel_b", 200.0]]:
		var g := hall(-14); var b = g[2]; g[1].safe = 99; b.parts.wear(q[0], 999.0, false); go(g, press()); var grip = b.grips[q[0]]; ok(grip.on, "a loose %s can be tied" % q[0])
		var ring = g[0].anchors.filter(func(a): return a.wind > 0)[0] if q[0] == "armour" else g[0].anchors.filter(func(a): return absf(a.p.x - 202.5) < 0.1)[0]
		b.x = 186.0 if q[0] == "armour" else 197.0; b._touch(T.DT); g[0].ties.take(grip); var tied: bool = g[0].ties.tie(ring); if q[0] == "wheel_b": b.st = "charge"; b.t = 0; b.face = -1.0
		else: b.st = "rest"
		for k in 240: go(g, press()); if b.parts.off(q[0]): break
		ok(tied and b.parts.off(q[0]), "%s: pulled off by the thread" % q[0]); var th: Array = g[0].ties.things.filter(func(t): return t.kind in ["wheel", "armour"]); ok(th.size() == 1 and (g[0].ties.lines.is_empty() or th[0].an in [g[0].ties.lines[0].a, g[0].ties.lines[0].b]), "and it hangs on the thread now")
	var g2 := hall(); go(g2, press()); ok(not g2[2].grips.armour.on, "what sits tight cannot be tied")

func things() -> void:
	# a wheel rolls, and presses the switch at the end of the hall
	var g := hall(-14); g[2].x = 195; g[1].safe = 99; g[2].st = "still"; var w: Ties.Thing = g[0].ties.thing(200.0, 5.2, "wheel"); g[0].ties.struck(w, Vector2.RIGHT, 10.0, false); var x0 := w.p.x; for k in 240: g[2].st = "still"; go(g, press())
	ok(w.p.x - x0 > 7.0, "a wheel he hits rolls (%.0f m)" % (w.p.x - x0)); ok(g[0].gear.st == "fast", "and starts the great gear where it rolls over the switch")
	g = hall(4.0); w = g[0].ties.thing(200.5, 5.0, "wheel"); var h: float = g[2].hp; g[0].ties.struck(w, Vector2.LEFT, 10.0, false); go(g, press(), 60); ok(g[2].hitby.has("wheel") and h - g[2].hp > 10, "its own wheel rolled into it: %.0f" % (h - g[2].hp))
	# its armour: a floor to stand on, a shield against what it spits
	g = hall(-14); var a: Ties.Thing = g[0].ties.thing(183.0, 6.0, "armour"); go(g, press(), 120); g[1].p = Vector2(183.0, 7.5); g[1].v = Vector2.ZERO; g[1].ground = false; go(g, press(), 90); ok(g[1].ground and g[1].ground_s == a.deck and g[1].p.y - T.HY > 4.2, "he stands on its armour"); ok(absf(a.p.y - 4.0 - a.half.y) < 0.05, "and it does not lift itself up (%.2f)" % a.p.y)
	g = hall(-14); a = g[0].ties.thing(188.0, 5.0, "armour"); go(g, press(), 60); g[2].bolts.append({"p": Vector2(192, 4.2), "pp": Vector2(192, 4.2), "v": Vector2(-9.5, 0), "mine": false, "t": 0.0}); g[1].p.x = 181.5; go(g, press(), 150); ok(g[2].bolts.is_empty() and g[1].hearts == T.HEARTS and heard(g, "blocked").size() == 1, "it stops a bolt that was meant for him")
	var s0: int = g[0].solids.size(); g[2].reset(0); ok(g[0].solids.size() < s0 and g[0].ties.things.all(func(t): return t.kind == "weight"), "a new try: nothing of it lies about")
	# many things, half a minute: nothing leaves the hall, nothing goes mad
	g = hall(-14); g[1].safe = 99; var bad := 0; for k in Parts.ALL: off(g, k)
	for k in 3600:
		if k % 200 == 0: for t in g[0].ties.things: if not t.hang: g[0].ties.struck(t, Vector2(1 if k % 400 else -1, 0.4).normalized(), 20.0, true)
		g[1].safe = 99; go(g, press()); for t in g[0].ties.things: bad += int(not t.p.is_finite() or t.v.length() > T.CAP + 0.1 or t.p.y < 3.9 or t.p.x < 146 or t.p.x > 218.5)
	ok(bad == 0 and g[0].ties.things.size() <= 9, "half a minute of kicking everything about: all in the hall (%d things)" % g[0].ties.things.size())

func fallen(x := -3.6) -> Array: var g := hall(x); g[2].st = "still"; g[2]._shove(200.0); return g
func finishers() -> void:
	var g := fallen(); ok(g[2].st == "stagger" and not g[2].fin, "it lies there: one last blow to choose")
	var plain := []; for o in [blow("heavy", 24, {"power": 0.0}), blow("heavy", 24, {"power": 1.0})]: g = fallen(); var h: float = g[2].hp; land(g, 2.7, 1.0, o); plain.append(h - g[2].hp)
	ok(plain[1] > plain[0] + 40 and heard(g, "finish")[0].k == "power", "POWER: a full heavy one takes %.0f instead of %.0f" % [plain[1], plain[0]])
	var h2: float = g[2].hp; land(g, 2.7, 1.0, blow("heavy", 24, {"power": 1.0})); ok(h2 - g[2].hp < plain[1] - 30 and heard(g, "finish").size() == 1, "one for each fall")
	g = fallen(); g[2].parts.wear("wheel_b", Parts.ALL.wheel_b.hp * 0.6, false); land(g, 2.0, 3.0, blow("grapple", 18)); ok(g[2].parts.off("wheel_b") and heard(g, "finish")[0].k == "extract", "EXTRACTION: tears off what is worn most, loose or not")
	g = fallen(); land(g, 2.0, 3.0, blow("grapple", 18)); ok(heard(g, "part_off").size() == 1, "and something even if nothing is worn")
	g = hall(0.0); g[2]._shove(200.0); g[1].p = Vector2(195, 9.4); g[1].ground = false; g[1].v = Vector2(0, 0); go(g, press()); for k in 40: go(g, press({"y": -1.0, "hit_p": k == 0})); if heard(g, "boss_hit").size(): break
	ok(heard(g, "boss_hit").size() == 1 and heard(g, "finish").is_empty() and not g[2].fin, "an ordinary bounce from near is not a last blow: nothing is chosen for him")
	g = hall(0.0); g[2]._shove(200.0); g[1].p = Vector2(195, 9.4); g[1].high = 15.0; g[1].ground = false; g[1].v = Vector2(0, -4); go(g, press({"y": -1.0, "hit_p": true})); var top := 0.0; for k in 60: go(g, press({"y": -1.0})); top = maxf(top, g[1].v.y)
	ok(top > 19 and g[1].bank > 40 and heard(g, "finish").size() == 1 and heard(g, "finish")[0].k == "momentum", "MOMENTUM: from above, thrown up at %.0f m/s with %.0f saved" % [top, g[1].bank])
	g = fallen(); for k in 3: land(g, -2.7, 1.0)
	ok(heard(g, "finish").is_empty() and g[2].st == "stagger", "ordinary blows stay ordinary, nothing is asked")

func overdrive() -> void:
	var g := hall(-16); var b = g[2]; b.phase = 1; b.x = 208.0; b.over_cd = 0.0; b.fight_t = 30; g[1].safe = 99; b._choose(); ok(b.st == "tell_over", "from its second phase on: the overdrive charge"); var told := heard(g, "tell"); ok(told.size() == 1 and told[0].for >= 1.2 and told[0].k == "over", "said %.1f s before" % (told[0].for if told.size() else 0.0))
	ok(b.path().size.x > 25 and b.path().position.x <= 172.1, "and where it will go is known: %s" % str(b.path()))
	var v := 0.0; for k in 420: g[1].safe = 99; go(g, press()); if b.st == "charge": v = maxf(v, absf(b.vx))
	ok(v > Boss.N.charge[1] + 4 and v <= T.CAP, "faster than any other (%.0f m/s)" % v); ok(heard(g, "crash").size() == 1, "and it ends in the wall"); ok(b.over_cd > 8, "not again for %.0f s" % b.over_cd)
	# answers
	g = hall(-16); b = g[2]; b.phase = 1; b.x = 208; b._tell_over(); g[1].p = Vector2(211.5, 8); var h := 0; for k in 6: if b.st == "tell_over": b.struck("core", blow("air", 14), Vector2.DOWN, at(b, -1.3, 3.8)); h += 1
	ok(b.st == "reel" and h >= 2 and heard(g, "choke").size() == 1, "%d blows on its engine while it winds up: it chokes" % h)
	g = hall(-16); b = g[2]; b.phase = 1; b.x = 208; g[1].safe = 99; b._tell_over(); g[0].trap = {"x": 190.0, "y": 4.0, "t": 9.0}; var falls := 0.0; for k in 330: g[1].safe = 99; go(g, press()); falls = maxf(falls, b.stg)
	ok(heard(g, "trip").size() == 1 and (falls > 45 or heard(g, "fall").size() > 0), "a thread over its way costs it far more than usual (%.0f)" % falls)
	g = hall(-9); b = g[2]; b.phase = 1; b.x = 208; b._tell_over(); g[1].p = Vector2(190, 9.2); for k in 330: g[1].p = Vector2(190, 9.2); g[1].v = Vector2.ZERO; go(g, press())
	ok(g[1].hearts == T.HEARTS, "over it nobody is hurt")
	g = hall(); b = g[2]; b.phase = 0; b.over_cd = 0; var any := false; for k in 100: b._choose(); any = any or b.st == "tell_over"
	ok(not any, "never in its first phase")

func gear() -> void:
	var g := hall(-14); var c = g[0].gear; ok(c != null and c.pads.size() == 2 and c.lifts.size() == 2, "the hall has a gear, two switches, two lifts"); go(g, press(), 30); ok(c.st == "slow", "it turns slowly while the beast is up")
	g[1].p = Vector2(c.pads[0].x0 - 2.5, 4 + T.HY); g[1].ground = true; g[1].v = Vector2.ZERO; for k in 60: g[2].st = "still"; go(g, press({"x": 1.0}))
	ok(c.st == "slow", "running over a switch does nothing"); g[1].p = Vector2((c.pads[0].x0 + c.pads[0].x1) / 2, 8); g[1].v = Vector2.ZERO; g[1].ground = false; g[2].x = 205; for k in 80: g[2].st = "still"; go(g, press())
	ok(c.st == "fast" and heard(g, "gear").size() == 1, "landing on it starts the gear")
	var s = c.lifts[0].s; var y0: float = c.lifts[0].y0; g[1].p = Vector2(s.r.get_center().x, s.r.end.y + T.HY); g[1].prev = g[1].p; g[1].ground = true; g[1].ground_s = s; g[1].v = Vector2.ZERO; var top := 0.0; var step := 0.0; var lost := 0
	for k in 700: g[2].st = "still"; g[2].x = 200; g[1].safe = 99; go(g, press()); top = maxf(top, g[1].p.y); step = maxf(step, absf(s.d.y) / T.DT); lost += int(not g[1].ground and k > 2)
	ok(top > y0 + 3.5 and lost == 0, "the balcony is a lift now: %.1f m up, and he never falls off it" % (top - y0 - T.HY)); ok(step < 7.0, "never faster than %.1f m/s" % step)
	for k in 1200: g[2].st = "still"; g[1].safe = 99; go(g, press())
	ok(c.st == "slow" and absf(s.r.end.y - y0) < 0.02 and s.d.length() < 0.0001, "after that everything is back where it was, and can be started again")
	# a winch pulls harder; torn, the gear chokes
	g = hall(-14); c = g[0].gear; var win = g[0].anchors.filter(func(a): return a.wind > 0)[0]; var calm: float = win.wind; c.start("test", Vector2.ZERO); go(g, press()); ok(win.wind > calm * 1.5, "the winches pull harder (%.0f instead of %.0f m/s)" % [win.wind, calm])
	var l = g[0].ties.line(win, g[2].horn); g[0].ties.lines.append(l); g[0].ties.snap(l); ok(c.st == "stopped", "a thread that snaps on a fast winch chokes the gear"); for k in 900: g[2].st = "still"; g[1].safe = 99; go(g, press())
	ok(c.st == "slow", "for a while")
	g[0].gear.start("test", Vector2.ZERO); go(g, press(), 100); g[2].reset(0); ok(c.st != "fast" and absf(c.lifts[0].s.r.end.y - c.lifts[0].y0) < 0.01, "a new try starts with a still gear")

func unbound() -> void:
	var g := hall(-9); var p = g[1]; for k in ["guard", "sling", "guard", "guard", "chain"]: p.feat(k)
	ok(p.free_t <= 0 and p.feats.size() == 3, "the same feat twice counts once (%d)" % p.feats.size()); p.feat("steal"); p.feat("part"); ok(p.free_t > 7.5 and heard(g, "unbound").size() == 1, "five different ones: UNBOUND for %.0f s" % p.free_t); ok(p.feats.is_empty(), "and the knots are empty again")
	# another dash in the air
	p.p.y = 12; p.ground = false; p.a = null; p.bank = 0; go(g, press({"x": 1.0, "dash_p": true}), 60); p.dash_ok = false; p.p.y = 12; p.dash_cd = 0; go(g, press({"x": 1.0, "dash_p": true})); go(g, press(), 1); ok(p.dash_t > 0, "a second dash in the air for nothing")
	p.dash_cd = 0; p.dash_t = 0; p.dash_ok = false; go(g, press({"x": 1.0, "dash_p": true})); ok(p.dash_t <= 0, "but not a third")
	# hurt ends it; time ends it
	g = hall(-9); p = g[1]; _free(p); p.hurt(Vector2(195, 4), "gore"); ok(p.free_t <= 0, "a blow that hurts ends it"); g = hall(-9); p = g[1]; _free(p); for k in 1000: g[2].st = "still"; go(g, press()); 
	ok(p.free_t <= 0 and heard(g, "bound").size() == 1, "and so does time")
	# the last blow of it: right through the beast, and only when he winds up for it
	g = hall(-9); p = g[1]; _free(p); p.bank = 100; g[2].parts.wear("wheel_f", 999.0, false); var h: float = g[2].hp; g[2].st = "still"; var i := press({"hit": true, "hit_p": true}); for k in 90: g[2].st = "still"; go(g, i)
	i = press()
	for k in 70:
		if g[2].st not in ["reel", "stagger"]: g[2].st = "still"
		go(g, i)
	var took: float = h - g[2].hp; ok(took > 80 and took <= K.BREAK_MOST + 60, "THREADBREAK: %.0f, never more than %.0f" % [took, K.BREAK_MOST]); ok(p.free_t <= 0 and p.bank < 5, "it costs what he saved, and it is over"); ok(g[2].parts.off("wheel_f"), "what was loose comes off")
	ok(p.hearts == T.HEARTS and p.p.is_finite(), "he comes out of it whole")
	g = hall(-9); p = g[1]; i = press({"hit": true, "hit_p": true}); for k in 90: g[2].st = "still"; go(g, i)
	go(g, press(), 3); ok(p.id == "heavy", "without it the same button is the heavy blow")
	g = hall(-9); p = g[1]; g[2].on = false; for k in ["guard", "sling", "steal", "chain", "part", "iron"]: p.feat(k)
	ok(p.free_t <= 0, "only while there is somebody to fight")
func _free(p) -> void: for k in ["guard", "sling", "steal", "chain", "part"]: p.feat(k)

func chains() -> void:
	var g := hall(-10); go(g, press()); var t = g[0].ties; for k in ["tie", "drop", "iron", "fall"]: t.link(k, Vector2(190, 5))
	var l: Array = t.log; t.link("fall", Vector2(190, 5)); ok(t.log.size() == 4 and t.chain == 4, "the same thing twice in a row is not a longer chain")
	ok(l.size() == 4 and l[0].parent == 0 and l[1].parent == l[0].id and l[3].parent == l[2].id and l.all(func(e): return e.chain == l[0].chain), "every step knows what led to it"); go(g, press(), int(Ties.LINK * 120) + 3); var done := heard(g, "chain_done"); ok(done.size() == 1 and done[0].steps == ["tie", "drop", "iron", "fall"], "at the end it is told once, from first to last")
	t.link("tie", Vector2.ZERO); ok(t.log[-1].chain != l[0].chain and t.log[-1].parent == 0, "a new one is a new one"); for k in 500: t.link("x" if k % 2 else "y", Vector2.ZERO)
	ok(t.log.size() <= Ties.MEMORY, "the memory is bounded (%d)" % t.log.size())

func switches() -> void:
	var g := hall(); g[0].off = {"parts": true, "finish": true, "over": true, "unbound": true, "gear": true, "bank": true}; var b = g[2]; b.parts.wear("horns", 999.0, true); b.parts.wear("horns", 999.0, true); ok(not b.parts.off("horns") and heard(g, "part").is_empty(), "parts can be switched off"); _free(g[1]); ok(g[1].free_t <= 0, "UNBOUND too"); g[1].save_up(50, "x"); ok(g[1].bank == 0, "the bank too"); b._shove(200); land(g, 2.7, 1.0, blow("heavy", 24, {"power": 1.0})); ok(heard(g, "finish").is_empty(), "and the last blows"); b.phase = 1; b.over_cd = 0; b._go("think"); var any := false; for k in 60: b._choose(); any = any or b.st == "tell_over"
	ok(not any, "and the overdrive")

func again() -> void:
	var g := hall(-14); var a0: int = g[0].anchors.size(); var s0: int = g[0].solids.size(); var t0: int = g[0].ties.things.size()
	for k in 60:
		for q in Parts.ALL: g[2].st = "think"; g[2].hp = 900; g[2].parts.wear(q, 999.0, false); g[2].parts.tear(q, "test")
		_free(g[1]); g[0].gear.start("x", Vector2.ZERO); go(g, press(), 5); g[2].reset(k % 3); g[1].spawn(Vector2(177, 4)); g[0].events.clear(); g[2].on = true; g[2].st = "still"
	ok(g[0].anchors.size() == a0 and g[0].solids.size() == s0 and g[0].ties.things.size() == t0, "sixty tries later the hall holds what it held: %d anchors, %d solids, %d things" % [g[0].anchors.size(), g[0].solids.size(), g[0].ties.things.size()])
	ok(Parts.ALL.keys().all(func(q): return g[2].parts.st(q) == Parts.WHOLE) and g[1].feats.is_empty() and g[1].free_t <= 0 and g[1].bank == 0 and g[2].over_cd > 0, "and everything is as at the first try")
