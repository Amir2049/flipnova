extends SceneTree
# godot --headless --path . -s tests/run.gd [-- --fights 20]   : the rules, without a picture
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Hands := preload("res://sim/hands.gd"); const Race := preload("res://sim/race.gd"); const Track := preload("res://sim/track.gd"); const Runner := preload("res://sim/runner.gd")
var fails := 0; var n := 0; var OFF := OS.get_environment("OFF").split(",", false)      # OFF=parts,over ... : the same without a system
func ok(c: bool, s: String) -> void:
	n += 1; if not c: fails += 1
	print(("ok   " if c else "FAIL ") + s)
func make(flat := false) -> Array:
	var w := World.new()
	if flat: w.box(-200, 200, -4, 0)
	else: w.build()
	var p := Player.new(); p.w = w; p.spawn(Vector2(0, 0) if flat else w.checks[0]); return [w, p]
func press(o := {}) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}; i.merge(o, true); return i
func _init() -> void:
	var args := OS.get_cmdline_user_args(); var part: String = args[0] if args.size() > 0 else "all"
	if part in ["all", "feel"]: feel()
	if part in ["all", "way"]: way()
	if part in ["all", "fast"]: fights(0.12, int(args[1]) if args.size() > 1 else 6)
	if part in ["all", "slow"]: fights(0.25, int(args[1]) if args.size() > 1 else 6)
	if part == "tracks": tracks(int(args[1]), int(args[2]))
	if part == "pieces": pieces(int(args[1]), int(args[2]))
	if part == "races": races(int(args[1]), int(args[2]))
	if part == "lazy": masher(args[1], int(args[2]))
	if part == "styles": styles(int(args[1]) if args.size() > 1 else 6, float(args[2]) if args.size() > 2 else 0.2, args[3] if args.size() > 3 else "")
	if part == "blows": blows()
	if part == "clumsy": clumsy(float(args[1]), int(args[2]), "whole" in args, int(args[3]) if args.size() > 3 else 0)
	print("%s: %d of %d passed" % [part, n - fails, n]); quit(1 if fails else 0)
func clumsy(late: float, runs: int, whole := false, from := 0) -> void:
	var falls := {}; var done := 0; var total := 0.0; var times := []; var won := 0; var tries := 0; var ft := 0.0; var why := {}
	for r in range(from, from + runs):
		var g := make(); var w = g[0]; var p = g[1]; var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.react = 0.2; var h := Hands.new(); h.late = late; h.rng.seed = r + 1; var t := 0.0; var f := 0; var last_x := 0.0; var b := Boss.new(); b.setup(w, p, r + 1); pi.b = b
		while t < 260 and p.p.x < 176:
			p.tick(h.pass_on(pi.input(T.DT), T.DT), T.DT); w.tick(T.DT); t += T.DT
			for k in w.checks.size(): if p.p.x > w.checks[k].x and p.ground: p.check = maxi(p.check, k)
			if p.ground: last_x = p.p.x
			if p.dead: f += 1; var z := "%d" % int(last_x); falls[z] = falls.get(z, 0) + 1; t += T.RETRY; w.again(p.check); p.spawn(w.checks[p.check])
		if p.p.x >= 176: done += 1; times.append(int(t))
		else: times.append("stuck at %.0f,%.0f thread %s" % [p.p.x, p.p.y, str(p.a != null)])
		for k in 6:      # six tries at the beast
			b.reset(0 if whole or k == 0 else b.phase); b.rng.seed = r * 10 + k; p.spawn(Vector2(177, 4)); w.events.clear(); var q := 0.0; tries += 1
			while q < 150 and not p.dead and b.hp > 0: p.tick(h.pass_on(pi.input(T.DT), T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); q += T.DT
			for e in w.events: if e.type == "hurt" or e.type == "die" and e.get("why", "") == "fall": why[e.why] = why.get(e.why, 0) + 1
			if b.hp <= 0: won += 1; ft += q; break
	print("     hands up to %.2f s late, one press in 12 forgotten: way done %d of %d in %s s, falls, by the last place he stood %s | beast: %d won, %d tries, %.0f s a win, hurt by %s" % [late, done, runs, str(times), str(falls), won, tries, ft / maxf(1, won), str(why)])
## who can beat the beast without playing the game? masher = runs at it, jumps, hits, never looks. walker = the pilot without a thread. camper = stands in the corner and hits.
func masher(kind: String, count: int) -> void:
	var won := 0; var len := 0.0; var died := 0.0; var left := 0; var by := {}; var held := 0.0; var all := 0.0
	for k in count:
		var g := make(); var w = g[0]; var p = g[1]; var b := Boss.new(); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = 0.25; p.spawn(Vector2(177, 4)); var t := 0.0; var rng := RandomNumberGenerator.new(); rng.seed = k + 1; var hits := 0.0; var jump := 0.0
		while t < 180 and not p.dead and b.hp > 0:
			var i := press()
			if kind == "pilot": i = pi.input(T.DT)
			elif kind == "walker": i = pi.input(T.DT); i.thread = false; i.thread_p = false
			else:
				hits -= T.DT; jump -= T.DT; i.x = signf(b.x - p.p.x) if kind == "masher" else -1.0
				if hits <= 0: hits = 0.12 + rng.randf() * 0.12; i.hit_p = true
				if jump <= 0 and kind == "masher": jump = 0.35 + rng.randf() * 0.4; i.jump_p = true
				i.jump = jump > 0.15
			p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; all += T.DT; if p.a: held += T.DT
		if b.hp <= 0: won += 1; len += t; left += p.hearts
		else: died += t
		for z in b.hitby: by[z] = by.get(z, 0) + int(b.hitby[z])
	print("     %s: won %d of %d, %.0f s a win, %.1f hearts left, lost after %.0f s, on the thread %.0f %% of the fight, hurt it with %s" % [kind, won, count, len / maxf(1, won), left / maxf(1, won), died / maxf(1, count - won), 100 * held / all, str(by)])
## one runner alone on one way: [seconds or -1, falls, where he fell]
func alone(track: int, late: float, miss: float, quick: float, seed_ := 1, cap := 100.0) -> Array:
	var r := Race.new(); r.setup(track, ""); var l = r.lanes[0]; l.brain = Runner.new(); l.brain.setup(l.w, l.pl, seed_, late, miss, quick); r.lanes[1].far = true; r.lanes[1].time = 0.0; r.t = 0.0; var at := []
	while l.time < 0 and r.t < cap: var f: int = l.falls; var px: float = l.pl.p.x; r.tick(l.brain.input(T.DT), T.DT); if l.falls > f: at.append(int(px)); if at.size() > 14: break
	return [l.time, l.falls, at, int(l.pl.p.x), int(l.w.finish)]
## the rival's three levels against unsteady hands: who wins, how close, who used whom as an anchor
func races(from: int, to: int) -> void:
	for lv in ["easy", "normal", "hard"]:
		var won := 0; var gap := []; var used := 0; var t0 := []; var t1 := []; var lead := 0
		for k in range(from, to):
			var r := Race.new(); r.setup(k, lv); var l = r.lanes[0]; var b := Runner.new(); b.setup(l.w, l.pl, k + 100, 0.2, 0.08, 0.3); var first := -1
			while not r.over and r.t < 110:
				r.tick(b.input(T.DT) if r.t >= 0 else r.idle(), T.DT)
				if r.winner < 0 and r.t > 2: var f := 0 if l.pl.p.x > r.lanes[1].pl.p.x + 1 else 1 if l.pl.p.x < r.lanes[1].pl.p.x - 1 else first; if f != first: lead += 1; first = f
				for q in 2: for e in r.lanes[q].w.events: if e.type == "past": used += 1
				for q in 2: r.lanes[q].w.events.clear()
			if r.winner == 0: won += 1
			if l.time > 0 and r.lanes[1].time > 0: gap.append(absf(l.time - r.lanes[1].time))
			if l.time > 0: t0.append(l.time)
			if r.lanes[1].time > 0: t1.append(r.lanes[1].time)
		var m := func(a: Array) -> float: return a.reduce(func(x, y): return x + y, 0.0) / maxf(1, a.size())
		print("     %s: unsteady hands won %d of %d, his %.1f s, rival %.1f s, %.1f lead changes and %.1f grabs a race" % [lv, won, to - from, m.call(t0), m.call(t1), float(lead) / (to - from), float(used) / (to - from)])
## a beast that stands still in front of him, for the blows one by one
func ring(at := -5.0, far := 60.0) -> Array:
	var w := World.new(); w.build(); var p := Player.new(); p.w = w; var b := Boss.new(); b.setup(w, p, 1); b.x = 195.0; b.on = true; b.st = "still"; p.spawn(Vector2(195.0 + at, 4)); p.safe = 0; b.face = -1.0; return [w, p, b]
func go(g: Array, i: Dictionary, s := 1) -> void: for k in s: g[1].tick(i, T.DT); g[2].tick(T.DT); i.jump_p = false; i.hit_p = false; i.thread_p = false; i.dash_p = false
func heard(g: Array, type: String) -> Array: return g[0].events.filter(func(e): return e.type == type)
const KK := preload("res://sim/attacks.gd")
func blows() -> void:
	# THREAD by tapping: on, off, off again when nothing is caught, off when the thread is gone
	var la := preload("res://sim/latch.gd").new(); var one := func(p: Dictionary, c: bool): return la.pass_on(press(p), c, T.DT)
	var a1: bool = one.call({"thread_p": true}, false).thread; for k in 30: one.call({}, true)
	var a2: bool = one.call({}, true).thread; var a3: bool = one.call({"thread_p": true}, true).thread; one.call({"thread_p": true}, false); for k in 80: one.call({}, false)
	var a4: bool = one.call({}, false).thread; one.call({"thread_p": true}, false); one.call({}, true); var a5: bool = one.call({}, false).thread
	ok(a1 and a2 and not a3 and not a4 and not a5, "thread by tapping: %s" % str([a1, a2, a3, a4, a5]))
	# the frames of every blow are what the table says, and one blow counts once
	var g := ring(4.3); g[1].face = -1.0; g[2].face = -1.0; var h: float = g[2].hp; go(g, press({"hit_p": true})); var first := -1.0; var t := T.DT; while g[1].hit_t >= 0 and t < 1: go(g, press()); t += T.DT; if first < 0 and g[2].hp < h: first = t
	ok(absf(first - 4 / 60.0) < 0.02 and absf(t - 15 / 60.0) < 0.02, "a lash lands after %.3f s and is over after %.3f s" % [first, t]); ok(heard(g, "boss_hit").size() == 1, "one blow, one hit (behind it, %.1f)" % (h - g[2].hp))
	# the chain
	g = ring(4.3); g[1].face = -1.0; for k in 3: go(g, press({"hit_p": true})); go(g, press(), 28)
	var ids := heard(g, "swing").map(func(e): return e.id); ok(ids == ["lash", "twin", "cross"], "three presses on the beast: %s" % str(ids))
	g = ring(-14); for k in 3: go(g, press({"hit_p": true})); go(g, press(), 34)
	ids = heard(g, "swing").map(func(e): return e.id); ok(ids == ["lash", "lash", "lash"], "three presses in the air: no chain %s" % str(ids))
	# it gets used to a blow. One other in between does not make it forget, three others do
	g = ring(4.0); var pw := []
	for q in ["air", "air", "air", "air", "orbit", "air", "rise", "orbit", "heavy", "sling", "air"]: g[1].id = q; g[1].hit_t = 0.1; g[1].v = Vector2.ZERO; g[1].ground = false; h = g[2].hp; g[2].st = "crash"; g[2].stg = 0; g[1].flow = 0; g[1]._land(g[1].targets.call()[0], Vector2(g[1].p.x - 1, g[1].p.y), g[1].K.A[q], true); pw.append(h - g[2].hp)
	ok(pw[1] == pw[0] and pw[3] < pw[1] * 0.9 and pw[5] < pw[1] * 0.9 and pw[10] > pw[0] * 0.95, "the same blow four times: %s, after one other still %.1f, after four others %.1f" % [str(pw.slice(0, 4).map(func(x): return snappedf(x, 0.1))), pw[5], pw[10]])
	# plates in front
	g = ring(-4.0); h = g[2].hp; go(g, press({"hit_p": true})); go(g, press(), 30); var f1: float = h - g[2].hp; g = ring(4.0); g[1].face = -1.0; go(g, press({"hit_p": true})); go(g, press(), 30); var f2: float = h - g[2].hp; ok(f1 < f2 * 0.45, "light blows slip off its front (%.1f, from behind %.1f)" % [f1, f2])
	# held: the heavy one. Missed, it holds him
	g = ring(-4.0); go(g, press({"hit": true, "hit_p": true})); go(g, press({"hit": true}), 100); go(g, press(), 60); ids = heard(g, "swing").map(func(e): return e.id); ok(ids == ["lash", "heavy"], "held and let go: %s" % str(ids)); ok(h - g[2].hp > 30 and h - g[2].hp > f1 * 6, "a full heavy blow cuts through the plates (%.1f)" % (h - g[2].hp))
	g = ring(-14); go(g, press({"hit": true, "hit_p": true})); go(g, press({"hit": true}), 100); go(g, press(), 20); go(g, press({"dash_p": true})); ok(g[1].dash_t <= 0, "a heavy blow into nothing: no dash out of it"); go(g, press(), 60); ok(g[1].hit_t < 0, "and it ends")
	g = ring(4.0); g[1].face = -1.0; go(g, press({"hit": true, "hit_p": true})); go(g, press({"hit": true}), 100); go(g, press(), 30); go(g, press({"dash_p": true})); go(g, press()); ok(g[1].dash_t > 0, "a heavy blow that landed lets him go")
	# up and down
	g = ring(4.0); go(g, press({"y": 1.0, "hit_p": true})); go(g, press({"y": 1.0}), 30); ok(g[1].p.y > 6.0 and heard(g, "swing")[0].id == "rise", "up + HIT lifts him (%.1f m)" % (g[1].p.y - 4.72))
	g = ring(0); g[1].p = Vector2(195, 10.5); g[1].ground = false; go(g, press({"y": -1.0, "hit_p": true})); go(g, press({"y": -1.0}), 50); ok(heard(g, "swing")[0].id == "bounce" and heard(g, "boss_hit").size() == 1 and g[1].p.y > 8.5, "down + HIT bounces off its back (%.1f m)" % (g[1].p.y - 7.7))
	g = ring(0); g[1].p = Vector2(195, 10.5); g[1].ground = false; var r0 := []; var air := 0.0
	for q in 2400:
		air += T.DT; var n0 := heard(g, "boss_hit").size(); go(g, press({"y": -1.0, "hit_p": g[1].v.y < 0 and g[1].p.y < 10.0 and g[1].hit_t < 0})); if heard(g, "boss_hit").size() > n0: r0.append(snappedf(g[1].v.y, 0.1))
		if g[1].ground and g[1].id != "bounce" or r0.size() > 12: break
	ok(r0.size() >= 2 and r0[-1] < r0[0] and r0.size() < 12, "every bounce after another is lower %s, he is down after %.1f s" % [str(r0), air])
	# parry: pressed just before the horns, not long before, not by hammering
	for q in [[0.05, true], [0.11, true], [0.20, false]]: g = ring(-4.6); g[2].st = "tell_gore"; g[2].t = g[2].n("tell_gore") - q[0]; g[1].alone = 9.0; go(g, press({"hit_p": true})); go(g, press(), 40); ok((heard(g, "guard").size() == 1) == q[1] and (g[1].hearts == T.HEARTS) == q[1], "HIT %.2f s before the horns: %s" % [q[0], "met" if q[1] else "too early"])
	g = ring(-4.6); g[2].st = "tell_gore"; g[2].t = 0.0; for k in 90: go(g, press({"hit_p": k % 12 == 0}))
	ok(heard(g, "guard").is_empty() and g[1].hearts < T.HEARTS, "hammering does not parry")
	g = ring(-12); g[2].st = "charge"; g[2].t = 0.3; g[2].vx = -17; var k := 0; while g[1].p.x - g[2].x < -g[2].HW - 1.7 and k < 200: k += 1; go(g, press())
	go(g, press({"hit_p": true})); go(g, press(), 20); ok(heard(g, "guard").size() == 1 and g[2].st == "reel", "a charge can be met too"); go(g, press({"hit_p": true})); go(g, press(), 20); ids = heard(g, "swing").map(func(e): return e.id); ok(ids[-1] == "counter" and g[2].stg > 45, "after it HIT is the counter, balance %.0f" % g[2].stg)
	# slip
	g = ring(-4.6); g[2].st = "tell_gore"; g[2].t = g[2].n("tell_gore") - 0.06; go(g, press({"x": 1.0, "dash_p": true})); go(g, press(), 30); ok(heard(g, "slip").size() == 1 and g[1].hearts == T.HEARTS, "a dash at the last moment is seen as one")
	# trap
	g = ring(-14); go(g, press({"y": -1.0, "thread": true, "thread_p": true})); ok(not g[0].trap.is_empty() and g[1].a == null, "down + THREAD strings a trap"); g[1].p = Vector2(177, 9); g[2].st = "charge"; g[2].vx = -15; for q in 80: g[2].tick(T.DT); if g[2].st == "reel": break
	ok(g[2].st == "reel" and g[2].stg > 30, "the beast falls over it (balance %.0f)" % g[2].stg)
	# balance
	g = ring(-9); g[2]._shove(99); g[2]._shove(5); ok(g[2].st == "stagger", "at 100 it falls"); go(g, press(), int(g[2].down_for() * 120) + 4); g[2].st = "still"; g[2]._shove(50); ok(absf(g[2].stg - 17.5) < 0.1, "when it is up again it is steadier (%.1f of 50)" % g[2].stg)
	# strength
	var most := 0.0; for z in KK.A: most = maxf(most, KK.A[z].dmg * KK.FULL_DMG * KK.MOST)
	g = ring(4.0); g[1].v = Vector2(24, 0); g[1].face = -1.0; h = g[2].hp; g[1]._begin("lash", Vector2.LEFT); g[1]._land({"what": "body", "v": Vector2.ZERO}, Vector2(197.7, 5), KK.A.lash, true); ok(absf(h - g[2].hp - 10.0) < 0.1, "flying away from it makes no blow stronger (%.1f)" % (h - g[2].hp))
	# no way to stay up for ever by hitting
	g = ring(4.6); g[1].p = Vector2(199.6, 6.5); g[1].ground = false; g[1].face = -1.0; var up := 0.0; for q in 1200: g[2].hp = 900; go(g, press({"hit_p": q % 24 == 0})); up += T.DT; if g[1].ground: break
	ok(up > 0.5 and up < 4.0, "hitting alone does not keep him in the air (%.1f s)" % up)
	# a corner is not a safe place: behind it on the floor it comes round, up in the air it shoots
	var got := {"home": {}, "sky": {}}
	for r in 30:
		g = ring(5.0); g[2].rng.seed = r; g[2].back_t = 9.0; g[2]._choose(); got.home[g[2].st] = got.home.get(g[2].st, 0) + 1
		g = ring(14.0); g[1].p.y = 12; g[2].face = 1.0; g[2].rng.seed = r; g[2].air_t = 9.0; g[2]._choose(); got.sky[g[2].st] = got.sky.get(g[2].st, 0) + 1
	ok(got.home.keys() == ["tell_gore"], "who stays behind it gets the horns: %s" % str(got.home)); ok(got.sky.get("tell_bolt", 0) > 20, "who stays up gets bolts: %s" % str(got.sky))
	# a bolt goes back to who hits once, it only bursts for who hammers
	for ham in [false, true]:
		g = ring(-14); g[1].face = 1.0
		for q in 8: go(g, press({"hit_p": ham})); go(g, press(), 14)
		g[1].p = Vector2(181, g[1].p.y); g[1].v = Vector2.ZERO; g[0].events.clear(); g[2].bolts.append({"p": g[1].p + Vector2(1.6, 0.2), "pp": g[1].p + Vector2(1.6, 0.2), "v": Vector2(-3, 0), "mine": false, "t": 0.0}); go(g, press({"hit_p": true})); go(g, press(), 24)
		ok(heard(g, "parry").size() == int(not ham) and heard(g, "fizz").size() == int(ham), "a bolt and %s" % ("hammering: it bursts" if ham else "one calm blow: it goes back"))
	# the slingshot: a short pull is a weak one, and the ring is slack after it
	var pl_ := []
	for far in [2.0, 9.0]: g = ring(-8); g[1].p = Vector2(187, 8); g[1].ground = false; var an = g[0].Anchor.new(); an.p = g[1].p + Vector2(0, far); g[1].a = an; g[1].length = far; go(g, press({"thread": true, "dash_p": true})); pl_.append(g[1].pull); go(g, press({"thread": true}), 70); pl_.append(an.cool)
	ok(pl_[0] < 0.05 and pl_[2] > 0.95 and pl_[1] > 1.0 and pl_[3] > 1.0, "slingshot from 2 m and from 9 m: pull %.2f and %.2f, the ring rests %.1f s more" % [pl_[0], pl_[2], pl_[3]])
	# after a death the beast keeps the phase he had reached, whole again up to its mark
	g = ring(); g[2].reset(1); ok(g[2].phase == 1 and absf(g[2].hp / g[2].HP - 0.659) < 0.01, "again: phase %d, %.0f %% of it left" % [g[2].phase, 100 * g[2].hp / g[2].HP])
	# a thread out of a fall
	g = ring(-8); g[0].solids[0].on = true; g[1].p = Vector2(188, 8); g[1].hurt(Vector2(189, 8), "gore"); go(g, press(), 6); go(g, press({"thread": true, "thread_p": true}), 3); ok(g[1].a != null, "hurt and thrown, a thread still catches him")
## the ways to fight side by side: who wins, how long, with what, how long nothing happens
func styles(count: int, late: float, only := "") -> void:
	var res := {}
	for kind in (["air", "ground", "thread", "mix", "weave", "masher", "camper", "waiter", "hopper"] if only == "" else only.split(",")):
		var won := 0; var len := 0.0; var left := 0; var all := 0.0; var by := {}; var why := {}; var gaps := []; var used := {}; var g_ := 0; var s_ := 0; var f_ := 0; var tr := 0; var open_t := 0.0; var fl := 0.0; var beast := 0.0; var off_n := 0; var ev := {}
		for k in count:
			var g := make(); var w = g[0]; var p = g[1]; var b := Boss.new(); b.setup(w, p, k + 1); for z in OFF: w.off[z] = true
			var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = late; pi.rng.seed = k + 1; pi.style = kind if kind in ["air", "ground", "thread", "mix", "weave"] else "ground"; p.spawn(Vector2(177, 4)); var t := 0.0; var rng := RandomNumberGenerator.new(); rng.seed = k + 1; var hits := 0.0; var jump := 0.0; var last := 0.0
			while t < 180 and not p.dead and b.hp > 0:
				var i := press()
				if kind == "hopper":      # stays over its back and does nothing but bounce
					var dd: float = b.x - p.p.x; i.x = clampf(dd, -1, 1) if absf(dd) > 0.3 else 0.0; if p.ground: i.jump_p = absf(dd) < 6 and int(t * 120) % 20 == 0; i.jump = true
					if not p.ground: i.jump = true; i.y = -1.0 if absf(dd) < 2.6 and p.p.y > b.y + b.H else 0.0; i.hit_p = i.y < 0 and p.v.y < 0 and p.hit_t < 0; i.thread = absf(dd) > 3.0 or p.p.y < b.y + 5; i.thread_p = i.thread and int(t * 120) % 12 == 0
				elif kind in ["masher", "camper"]:
					hits -= T.DT; jump -= T.DT; i.x = signf(b.x - p.p.x) if kind == "masher" else -1.0
					if hits <= 0: hits = 0.12 + rng.randf() * 0.12; i.hit_p = true
					if jump <= 0 and kind == "masher": jump = 0.35 + rng.randf() * 0.4; i.jump_p = true
					i.jump = jump > 0.15
				else:
					i = pi.input(T.DT)
					if kind == "waiter" and not b.open(): i.hit = false; i.hit_p = false      # does nothing until it lies open
				p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT; if b.open(): open_t += T.DT
				fl += p.flow * T.DT
				for e in w.events:
					if e.type == "boss_hit" and e.why not in ["crash"] or e.type == "clank": gaps.append(t - last); last = t
					elif e.type == "swing": used[e.id] = used.get(e.id, 0) + 1
					elif e.type == "guard": g_ += 1
					elif e.type == "slip": s_ += 1
					elif e.type == "fall": f_ += 1
					elif e.type == "trip": tr += 1
					elif e.type == "hurt": why[e.why] = why.get(e.why, 0) + 1
					elif e.type == "part_off": off_n += 1
					elif e.type in ["unbound", "choke", "gear", "steal"]: ev[e.type] = ev.get(e.type, 0) + 1
					elif e.type == "finish": ev[e.k] = ev.get(e.k, 0) + 1
					elif e.type == "tell" and e.k == "over": ev.over = ev.get("over", 0) + 1
				w.events.clear()
			all += t; if b.hp <= 0: won += 1; len += t; left += p.hearts
			beast += b.hp; for z in b.hitby: by[z] = by.get(z, 0) + int(b.hitby[z])
		gaps.sort(); var tot := 0.0; for z in by: tot += by[z]
		for z in by: by[z] = int(round(100.0 * by[z] / maxf(1, tot)))
		var G := func(q: float) -> float: return gaps[int((gaps.size() - 1) * q)] if gaps.size() else 0.0
		res[kind] = won; print("     %-7s won %d of %d, %.0f s a win, hearts %.1f, beast had %d left | %.0f blows a minute, between them %.1f s, one in ten over %.1f, longest %.1f | parry %.1f slip %.1f fall %.1f trip %.1f a fight, flow %.1f, open %.0f %% | hurt by %s\n             damage %% %s" % [kind, won, count, len / maxf(1, won), left / maxf(1.0, won), int(beast / maxi(1, count - won)), gaps.size() / all * 60, G.call(0.5), G.call(0.9), G.call(1.0), g_ / float(count), s_ / float(count), f_ / float(count), tr / float(count), fl / all, 100 * open_t / all, str(why), str(by)]); print("             parts off %.1f a fight, all of them %s" % [off_n / float(count), str(ev)])
	if only == "": ok(res.air > 0 and res.ground > 0 and res.thread > 0 and res.mix > 0, "every way to fight can win"); ok(res.masher + res.camper + res.waiter <= 1, "hammering, hiding in the corner and waiting for it to lie open do not")
## which piece throws people off
func pieces(from: int, to: int) -> void:
	var clean := {}; var hard := {}; var met := {}; var ex := {}
	for k in range(from, to):
		var w := World.new(); Track.make(w, k)
		for m in 2:
			var c := alone(k, 0.22 * m, 0.08 * m, 0.6 - 0.4 * m, 1, 60.0)
			for q in w.pieces: if m == 0: met[q[1]] = met.get(q[1], 0) + 1
			for z in c[2]:
				var name := "start"; for q in w.pieces: if q[0] - 3 < z: name = q[1]
				var h := clean if m == 0 else hard; h[name] = h.get(name, 0) + 1; if m == 0: ex[name] = "%d@%d" % [k, z]
	print("     met %s\n     falls clean %s %s\n     falls unsteady %s" % [str(met), str(clean), str(ex), str(hard)])
func tracks(from: int, to: int) -> void:
	var good := []; var why := {}; var sum := 0.0
	for k in range(from, to):
		var c := alone(k, 0.0, 0.0, 0.6); if c[0] < 0 or c[1] > 0: why["clean"] = why.get("clean", 0) + 1; if to - from < 13: print("     %d clean %s" % [k, str(c)])
		if c[0] < 0 or c[1] > 0: continue
		var worst := 0.0; var falls := 0; for s in [1, 2]: var u := alone(k, 0.22, 0.08, 0.2, s, 75.0); worst = maxf(worst, u[0] if u[0] > 0 else 999.0); falls += u[1]
		if to - from < 13: print("     %d clean %.1f, unsteady at worst %.1f, falls %d" % [k, c[0], worst, falls])
		if worst > 70 or falls > 6: why["unsteady"] = why.get("unsteady", 0) + 1; continue
		good.append([k, int(c[0] * 100), falls]); sum += c[0]
	print("GOOD ", JSON.stringify(good)); print("     ways %d-%d: %d good, %.1f s for the clean runner; refused %s" % [from, to, good.size(), sum / maxf(1, good.size()), str(why)])
func feel() -> void:
	var g := make(true); var w = g[0]; var p = g[1]; var t := 0.0
	while p.v.x < T.RUN - 0.05 and t < 1: p.tick(press({"x": 1.0}), T.DT); t += T.DT
	ok(t < 0.13, "full speed in %.3f s" % t)
	p.tick(press({"jump": true, "jump_p": true}), T.DT); t = 0; var y0: float = p.p.y
	while p.v.y > 0: p.tick(press({"jump": true}), T.DT); t += T.DT
	ok(absf(t - 0.345) < 0.02, "top of the jump after %.3f s, %.2f m high" % [t, p.p.y - y0])
	g = make(true); w = g[0]; p = g[1]; var a = w.anchor(4, 9); p.tick(press({"jump": true, "jump_p": true}), T.DT); for k in 20: p.tick(press({"jump": true}), T.DT)
	p.tick(press({"thread": true, "thread_p": true, "x": 1.0}), T.DT); ok(p.a == a, "the thread catches"); var worst := 0.0; var low := 9.0; var top := 0.0
	for k in 1200: p.tick(press({"thread": true}), T.DT); worst = maxf(worst, p.p.distance_to(a.p) - p.length); low = minf(low, p.p.y - T.HY); if k > 600: top = maxf(top, p.speed())
	ok(worst < 0.02, "never longer than itself (%.4f m)" % worst); ok(low > 0.3, "does not scrape the floor (%.2f m)" % low); ok(top < 16, "10 s of hanging make no speed out of nothing (%.1f m/s)" % top)
	for k in 1200: p.tick(press({"thread": true, "x": signf(p.v.x)}), T.DT); top = maxf(top, p.speed())
	ok(top <= T.CAP + 0.5, "pumping has a ceiling (%.1f m/s)" % top)
	var sp: float = p.speed(); p.tick(press(), T.DT); ok(p.a == null and p.speed() >= sp * 0.98, "letting go keeps the speed")
	g = make(true); w = g[0]; p = g[1]; w.box(3, 4, 5, 9); w.anchor(7, 9); p.tick(press(), T.DT); ok(p.aim == null, "no thread through a wall")
	g = make(true); w = g[0]; p = g[1]; w.box(6, 6.5, 0, 12); for k in 200: p.tick(press({"x": 1.0, "dash_p": k % 60 == 0}), T.DT)
	ok(p.p.x < 6.0 - T.HX + 0.01, "a dash does not go through a wall")
	g = make(true); w = g[0]; p = g[1]; w.solids.clear(); w.box(169, 221, -8, 4); p.spawn(Vector2(180, 4)); var jump_x := 0.0; for k in 400: var bx: float = p.p.x; p.tick(press({"x": 1.0, "jump": true, "jump_p": k % 100 == 0}), T.DT); jump_x = maxf(jump_x, absf(p.p.x - bx))
	ok(jump_x < 0.2, "far from the start he does not leap about (%.3f m a step)" % jump_x)
	var g1 := make(); var g2 := make(); var q1 := Pilot.new(); var q2 := Pilot.new(); q1.w = g1[0]; q1.pl = g1[1]; q2.w = g2[0]; q2.pl = g2[1]; for k in 2400: g1[1].tick(q1.input(T.DT), T.DT); g1[0].tick(T.DT); g2[1].tick(q2.input(T.DT), T.DT); g2[0].tick(T.DT)
	ok(g1[1].p == g2[1].p, "the same buttons, the same flight")
func way() -> void:
	var g := make(); var w = g[0]; var p = g[1]; var pi := Pilot.new(); pi.w = w; pi.pl = p; var t := 0.0; var log := []; var fast := 0.0
	while t < 170 and p.p.x < 176:
		p.tick(pi.input(T.DT), T.DT); w.tick(T.DT); t += T.DT; fast = maxf(fast, p.speed())
		for k in w.checks.size(): if p.p.x > w.checks[k].x and p.ground: p.check = maxi(p.check, k)
		if p.dead: log.append("%.0f,%.0f" % [p.p.x, p.p.y]); w.again(p.check); p.spawn(w.checks[p.check]); if log.size() > 12: break
	ok(p.p.x >= 176, "the journey can be done: %.1f s, fell %d times %s, top speed %.1f; stands at %.0f,%.0f" % [t, log.size(), str(log), fast, p.p.x, p.p.y])
	var bad := []      # who falls starts again from the last place: from every one of them the next must be in reach, with everything that hangs on time set back
	for k in w.hall():
		g = make(); w = g[0]; p = g[1]; pi = Pilot.new(); pi.w = w; pi.pl = p; p.check = k; w.again(k); p.spawn(w.checks[k]); var u := 0.0
		while u < 45 and not p.dead and not (p.ground and p.p.x > w.checks[k + 1].x): p.tick(pi.input(T.DT), T.DT); w.tick(T.DT); u += T.DT
		if p.dead or u >= 45: bad.append("%d: %.0f,%.0f" % [k, p.p.x, p.p.y])
	ok(bad.is_empty(), "from each of %d places the next one is in reach %s" % [w.hall(), str(bad)])
func fights(react: float, count: int) -> void:
	var won := 0; var len := 0.0; var left := 0; var why := {}; var by := {}; var worst := ""
	for k in count:
		var g := make(); var w = g[0]; var p = g[1]; var b := Boss.new(); b.setup(w, p, k + 1); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = react; p.spawn(Vector2(177, 4)); var t := 0.0
		while t < 150 and not p.dead and b.hp > 0: p.tick(pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT
		if b.hp <= 0: won += 1; len += t; left += p.hearts
		for e in w.events: if e.type == "hurt": why[e.why] = why.get(e.why, 0) + 1
		for z in b.hitby: by[z] = by.get(z, 0) + int(b.hitby[z])
		worst += " %d@%d" % [int(b.hp), int(t)]
	print("     pilot who sees %.2f s late: won %d of %d, mean %.0f s, hearts left %.1f, hurt by %s, hurt it with %s | beast left@seconds %s" % [react, won, count, len / maxf(1, won), left / maxf(1, won), str(why), str(by), worst])
	if react < 0.2: ok(won > 0, "the beast can be beaten")
