extends SceneTree
# THE CRITIC: tries to break the fight instead of proving that it works.   godot --headless --path . -s tests/audit.gd -- PART ...
#   one N        players who know how to move but use ONE blow only                          loops SECONDS SEED   blind loops of buttons, bred for damage: does a trick win?
#   depth N LATE what the time of a fight is made of, for each way to fight                   hands   presses: how soon, how many are lost, how many blows in the air
# KING=1 (2, 3) in front of it: against the puppet king
#   without N    the same player with one thing taken away: is it missed?
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd")
func _init() -> void:
	var a := OS.get_cmdline_user_args(); match a[0]:
		"one": one(int(a[1]), a[2].split(",") if a.size() > 2 else PackedStringArray(ONE))
		"loops": loops(float(a[1]), int(a[2]))
		"depth": depth(int(a[1]), float(a[2]), a[3].split(",") if a.size() > 3 else PackedStringArray(["air", "ground", "thread", "mix"]))
		"hands": hands()
		"known": known(int(a[1]), float(a[2]) if a.size() > 2 else 0.0, int(a[3]) if a.size() > 3 else 0)
	quit()
func none() -> Dictionary: return {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash": false, "dash_p": false, "hit": false, "hit_p": false}
func fight(seed_: int) -> Array:
	var w := World.new(); w.king = OS.has_environment("KING"); w.build(); var p := Player.new(); p.w = w; var b = preload("res://sim/king.gd").new() if w.king else Boss.new(); b.setup(w, p, seed_); if w.king and OS.has_environment("CUT"): w.stays.mask(127)
	if w.king: w.again(w.hall()); b.grade = int(OS.get_environment("KING")) - 1
	p.spawn(Vector2(w.ARENA.position.x + 5.0, w.ARENA.position.y)); for z in OS.get_environment("OFF").split(",", false): w.off[z] = true
	return [w, p, b]
func edges(i: Dictionary, last: Dictionary) -> Dictionary:
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i[k] and not last.get(k, false)
	return i
func step(g: Array, i: Dictionary) -> void: g[1].tick(i, T.DT); g[2].tick(T.DT); g[0].tick(T.DT)

# ---------------------------------------------------------------- one blow only
const ONE := ["clever", "lash", "heavy", "rise", "air", "bounce", "orbit", "grapple", "sling", "counter"]
## what a stubborn player does who found one blow and nothing else. He defends himself (dash, jump) with 0.2 s of delay
func stub(k: String, g: Array, pi, last: Dictionary, m: Dictionary) -> Dictionary:
	var p = g[1]; var b = g[2]; var i: Dictionary = pi.input(T.DT); var d: float = b.x - p.p.x; var free: bool = not last.get("hit", false)
	var tell: bool = b.st in ["tell_gore", "gore", "tell_tail", "tail", "charge"] and b.t > 0.2 or b.st == "tell_shake"
	match k:
		"lash", "heavy", "clever":      # behind it, on the floor; jumps over the tail
			i = none(); var hs: Array = m.get("h", []); hs.append([b.st, b.t]); if hs.size() > 24: hs.pop_front()
			m.h = hs; var st: String = hs[0][0]; var at: float = hs[0][1] + 0.2 + m.get("o", 0.0); if st != m.get("s", ""): m.s = st; m.o = pi.rng.randfn(0.0, 0.045)
			var want: float = b.x - b.face * (b.HW + 1.2); i.x = clampf((want - p.p.x) * 2, -1, 1) if absf(want - p.p.x) > 0.5 else signf(d) * 0.3
			if st == "tell_tail" and at > b.n("tell_tail") - 0.12: m.j = 0.3
			for q in b.waves: if absf(q.x - p.p.x) < 3 and (p.p.x - q.x) * q.d > 0: m.j = 0.3
			if st == "tell_shake": i.x = -signf(d); if at > b.n("tell_shake") - 0.06: i.dash = not last.get("dash", false)
			if st in ["tell_gore", "tell_charge", "charge"] and (p.p.x - b.x) * b.face > 0: m.j = 0.35; i.x = -b.face; i.dash = not last.get("dash", false) and not p.ground
			m.j = m.get("j", 0.0) - T.DT; i.jump = m.j > 0
			if absf(d) < b.HW + 2.2 and p.ground:
				if k == "lash": i.hit = free and (p.hit_t < 0 or p.hit_done)
				elif k == "clever":      # the same place, the same defence, but another blow each time
					if free and (p.hit_t < 0 or p.hit_done and p.hit_t > p._up() + K.INTO): i.hit = true; i.y = 1.0 if p.last_id == "cross" or p.id == "cross" else 0.0
				else: m.w = m.get("w", 0.0) + T.DT; i.hit = m.w < 0.65; if m.w > 0.70: m.w = 0.0
			elif k == "clever" and not p.ground and free and p.a == null and absf(d) < b.HW + 2.2 and p.dash_t <= 0 and (p.hit_t < 0 or p.hit_done and p.hit_t > p._up() + K.INTO):
				i.hit = true; i.y = -1.0 if p.id in ["air", "rise"] and p.p.y > b.y + b.H or p.last_id == "air" and p.hit_t < 0 else 0.0
		"rise":
			i.hit = false; if absf(d) < b.HW + 1.8 and p.ground and not tell and free: i.y = 1.0; i.x = 0.0; i.hit = true; i.thread = false
		"bounce":
			i.hit = false; if not p.ground and p.a == null and absf(d) < 2.8 and p.p.y > b.y + b.H: i.x = clampf(d, -1, 1); i.y = -1.0; i.thread = false; i.hit = free and p.hit_t < 0 and p.v.y < 3
		"air": if p.ground or p.a: i.hit = false
		"orbit":
			i.hit = p.a != null and not p.a.boss and absf(d) < b.HW + 2.8 and free and p.hit_t < 0
		"grapple":
			i.hit = false; if p.aim and p.aim.boss and b.st != "tell_shake": i.thread = true
			if p.a and p.a.boss: i.thread = true; i.hit = free and p.id != "grapple"
		"sling":
			i.hit = false; if p.a and not p.a.boss and absf(d) > 2.5 and absf(d) < 12: i.thread = true; i.dash = not last.get("dash", false)
			if p.fling > 0: i.x = signf(d); i.y = 0; i.thread = false; i.dash = false; i.hit = b.body().grow(K.STONE - 1.0).has_point(p.p) and free
		"counter":      # stands in front of the horns and waits
			i = none(); if absf(d) > b.HW + 1.6: i.x = signf(d)
			var see: Array = m.get("h", []); see.append([b.st, b.x, b.t, b.face, b.vx]); if see.size() > 24: see.pop_front()
			m.h = see; pi.last = last; pi._defend(i, see[0])
	return i
func one(count: int, kinds: PackedStringArray) -> void:
	for k in kinds:
		var won := 0; var t_ := 0.0; var left := 0.0; var by := 0.0; var all := 0.0; var secs := 0.0
		for s in count:
			var g := fight(s + 1); var pi := Pilot.new(); pi.w = g[0]; pi.pl = g[1]; pi.b = g[2]; pi.rng.seed = s + 1; pi.style = "air"; var last := {}; var t := 0.0; var m := {}
			while t < 150 and not g[1].dead and g[2].hp > 0:
				var i := edges(stub(k, g, pi, last, m), last); last = i; pi.last = i; step(g, i); g[0].events.clear(); t += T.DT
			if g[2].hp <= 0: won += 1; t_ += t
			else: left += g[2].hp
			secs += t; for z in g[2].hitby: all += g[2].hitby[z]; if z == k or k == "lash" and z in ["twin", "cross", "clank"]: by += g[2].hitby[z]
		print("only %-8s won %d of %d, %s s a win, beast had %d left, %.1f damage a second, %.0f %% of it from that blow" % [k, won, count, "%.0f" % (t_ / won) if won else "-", int(left / maxi(1, count - won)), all / secs, 100 * by / maxf(1, all)])

# ---------------------------------------------------------------- blind loops
const BTN := ["", "hit", "hit", "hold", "thread", "dash", "jump", "jump", "sling"]
func gene(r: RandomNumberGenerator) -> Array: return [r.randi_range(-1, 1), r.randi_range(-1, 1), BTN[r.randi() % BTN.size()], r.randf_range(0.05, 0.6)]
## the player knows on which side the beast is, nothing more; he plays the same buttons over and over
func blind(gs: Array, seed_: int, shaky := 0.0, cap := 100.0) -> Array:
	var rr := RandomNumberGenerator.new(); rr.seed = seed_; var off := 0.0; var g := fight(seed_); var p = g[1]; var b = g[2]; var last := {}; var t := 0.0; var n := 0; var u := 0.0
	while t < cap and not p.dead and b.hp > 0:
		var i := none()
		if not b.on: i.x = 1.0
		else:
			var q: Array = gs[n]; i.x = q[0] * signf(b.x - p.p.x); i.y = float(q[1])
			match q[2]:
				"hit": i.hit = u < 0.05
				"hold": i.hit = true
				"thread": i.thread = true
				"dash": i.dash = true
				"jump": i.jump = true
				"sling": i.thread = true; i.dash = u > 0.08
			u += T.DT; if u > q[3] + off: u = 0.0; n = (n + 1) % gs.size(); off = rr.randfn(0.0, shaky)
		i = edges(i, last); last = i; step(g, i); g[0].events.clear(); t += T.DT
	return [b.HP - b.hp, t, b.hp <= 0, b.hitby, p.hearts]
func loops(secs: float, seed_: int) -> void:
	var r := RandomNumberGenerator.new(); r.seed = seed_; var pool := []; var t0 := Time.get_ticks_msec(); var tried := 0; var won := 0
	while Time.get_ticks_msec() - t0 < secs * 1000:
		var gs := []
		if pool.size() < 24 or r.randf() < 0.2:
			for k in r.randi_range(1, 7): gs.append(gene(r))
		else:
			gs = pool[int(r.randf() * r.randf() * pool.size())][1].duplicate(true); for k in r.randi_range(1, 2): match r.randi() % 4:
				0: gs[r.randi() % gs.size()] = gene(r)
				1: if gs.size() < 9: gs.insert(r.randi() % (gs.size() + 1), gene(r))
				2: if gs.size() > 1: gs.remove_at(r.randi() % gs.size())
				3: var q: Array = gs[r.randi() % gs.size()]; q[3] = clampf(q[3] * r.randf_range(0.6, 1.6), 0.03, 0.9)
		var sum := 0.0; for s in 2: var z := blind(gs, s * 7 + 1, 0.03); sum += z[0]; won += int(z[2]); tried += 1
		pool.append([sum / 2, gs]); pool.sort_custom(func(x, y): return x[0] > y[0]); if pool.size() > 24: pool.pop_back()
	print("%d blind fights, %d won while breeding. The best three, over 16 other fights:" % [tried, won])
	for k in 3:
		var w := 0; var d := 0.0; var t := 0.0; var by := {}
		for s in 16: var z := blind(pool[k][1], 100 + s, 0.03); w += int(z[2]); d += z[0] / 16; t += z[1] / 16; for h in z[3]: by[h] = by.get(h, 0) + int(z[3][h] / 16)
		print("  won %d of 16, took %d of 1750 in %.0f s  %s\n     %s" % [w, d, t, str(by), str(pool[k][1].map(func(q): return "%s%s%s %.2f" % [{-1: "away ", 0: "", 1: "to "}[q[0]], {-1: "down ", 0: "", 1: "up "}[q[1]], q[2], q[3]]))])

## every trick that once won with closed eyes: none of them may come back
const TRICKS := [
	[[0, 0, "hit", 0.44], [1, 0, "sling", 0.27], [1, -1, "dash", 0.09], [1, -1, "sling", 0.13]],
	[[-1, -1, "sling", 0.19], [1, -1, "thread", 0.11], [0, 1, "hit", 0.13], [1, -1, "sling", 0.25], [1, 0, "hold", 0.51]],
	[[1, -1, "hit", 0.17], [1, 0, "sling", 0.27], [1, -1, "dash", 0.09], [-1, -1, "jump", 0.08]],
	[[-1, -1, "sling", 0.20], [0, 1, "hit", 0.13], [1, -1, "sling", 0.33]],
	[[1, 0, "hit", 0.06], [1, -1, "hit", 0.19], [-1, -1, "", 0.21], [0, 0, "hold", 0.12], [1, 1, "sling", 0.33]],
	[[1, 0, "hit", 0.05], [1, -1, "hit", 0.19], [0, 0, "hold", 0.14], [1, 1, "sling", 0.33]],
	[[0, -1, "hit", 0.28], [-1, -1, "sling", 0.20], [0, 1, "hit", 0.13], [1, -1, "sling", 0.33], [1, 0, "hold", 0.41]],
]
func known(count: int, shaky: float, from := 0) -> void:
	var all := 0; var worst := 0
	for gs in TRICKS:
		var w := 0; var d := 0.0; var t := 0.0; for s in count: var z := blind(gs, 300 + from + s, shaky); w += int(z[2]); d += z[0] / count; t += z[1] / count
		all += w; worst = maxi(worst, w); print("  trick won %d of %d, took %d in %.0f s" % [w, count, d, t])
	print("closed eyes, fingers off by %.2f s: %d of %d won, the best trick %d of %d" % [shaky, all, count * TRICKS.size(), worst, count])

# ---------------------------------------------------------------- what a fight is made of
func depth(count: int, late: float, kinds: PackedStringArray) -> void:
	for kind in kinds:
		var tm := {}; var all := 0.0; var after := 0; var hits := 0; var chain := []; var ch := 0; var starts := {}; var miss := {}; var from := {}; var moves := {}; var reach_t := 0.0; var idle := 0.0; var quiet := []; var fast := 0.0; var gap := 0.0; var won := 0; var kd := []; var seq := {}
		for s in count:
			var g := fight(s + 1); var p = g[1]; var b = g[2]; var pi := Pilot.new(); pi.w = g[0]; pi.pl = p; pi.b = b; pi.react = late; pi.rng.seed = s + 1; pi.style = kind; var t := 0.0; var let := 9.0; var prev := ""; gap = 0.0; var last_id := ""
			while t < 150 and not p.dead and b.hp > 0:
				step(g, pi.input(T.DT)); t += T.DT; if not b.on: g[0].events.clear(); continue
				all += T.DT; let += T.DT; gap += T.DT; if p.a: let = 0.0
				tm[b.st] = tm.get(b.st, 0.0) + T.DT; if p.v.length() > 12: fast += T.DT
				if absf(b.x - p.p.x) < b.HW + 2.7: reach_t += T.DT
				if p.ground and ch > 0: chain.append(ch); ch = 0
				for e in g[0].events:
					if e.type == "swing": starts[e.id] = starts.get(e.id, 0) + 1
					elif e.type == "boss_hit" and e.blow or e.type == "clank":
						hits += 1; if let < 1.0: after += 1
						if gap > 2.0: quiet.append(gap)
						gap = 0.0; if not p.ground: ch += 1
						var id: String = e.get("why", "clank"); from[id] = from.get(id, 0) + 1; if prev != "": seq[prev + ">" + id] = seq.get(prev + ">" + id, 0) + 1
						prev = id
					elif e.type == "tell": moves[e.k] = moves.get(e.k, 0) + 1
				g[0].events.clear()
			if b.hp <= 0: won += 1; kd.append(b.falls)
		chain.sort(); var pc := func(x: float) -> int: return int(round(100 * x / all))
		for k in starts: miss[k] = "%d/%d" % [from.get(k, 0), starts[k]]
		for k in tm: tm[k] = pc.call(tm[k])
		var top := seq.keys(); top.sort_custom(func(x, y): return seq[x] > seq[y]); var h := 0.0; var tot := 0.0; for k in seq: tot += seq[k]
		for k in seq: h -= seq[k] / tot * log(seq[k] / tot) / log(2.0)
		print("%s: won %d/%d, %d hits, %.0f %% within 1 s of the thread, near it %d %% of the time, faster than running %d %%, waits over 2 s: %d a fight (worst %.1f), falls %s\n   beast's time %% %s\n   its moves %s\n   landed/started %s\n   hits in one flight: median %d, one in ten %d, most %d | pairs of blows: %.1f bits, commonest %s" % [kind, won, count, hits, 100.0 * after / maxi(1, hits), pc.call(reach_t), pc.call(fast), quiet.size() / count, quiet.max() if quiet else 0.0, str(kd), str(tm), str(moves), str(miss), chain[chain.size() / 2] if chain else 0, chain[int(chain.size() * 0.9)] if chain else 0, chain[-1] if chain else 0, h, str(top.slice(0, 4).map(func(k): return "%s %d%%" % [k, 100 * seq[k] / tot]))])

# ---------------------------------------------------------------- fingers
func still(at: Vector2, face := -1.0) -> Array:
	var g := fight(1); var b = g[2]; b.x = 195.0; b.on = true; b.st = "still"; b.face = face; b.horn.on = false; g[1].spawn(at); g[1].safe = 0; return g
func hands() -> void:
	for hz in [3.0, 5.0, 7.0, 9.0, 12.0]:      # hammering at a beast that stands still: does every press become a blow?
		var g := still(Vector2(190.8, 0.0), 1.0); g[1].p.y = g[2].y + T.HY; g[1].face = 1.0; for k in 30: step(g, none())
		var pr := 0; var sw := 0; var next := 0.0; var t := 0.0; var wait := []; var at := 0.0
		while t < 6.0:
			var i := none(); next -= T.DT; if next <= 0: next += 1.0 / hz; i.hit_p = true; i.hit = true; pr += 1; at = t
			g[2].hp = 1450; g[2].stg = 0; g[2].rage = 0; g[2].st = "still"; g[1].tick(i, T.DT); g[2].t = 0; t += T.DT
			for e in g[0].events: if e.type == "swing": sw += 1; wait.append(t - at)
			g[0].events.clear()
		wait.sort(); print("on the floor, %.0f presses a second: %d of %d became a blow, median %.0f ms, worst %.0f ms after the press" % [hz, sw, pr, wait[wait.size() / 2] * 1000, wait[-1] * 1000])
	for late in [0.0, 0.05, 0.1, 0.15]:      # a flight over its back: bounce, lash, lash, thread …
		var res := []; for s in 24:
			var g := still(Vector2(193.5 + s * 0.12, 12.0)); var p = g[1]; p.ground = false; p.p.y = g[2].y + g[2].H + 3.0; var r := RandomNumberGenerator.new(); r.seed = s; var n := 0; var t := 0.0; var cd := 0.0; var last := {}
			while t < 6.0 and not p.ground:
				var i := none(); i.x = clampf(g[2].x - p.p.x, -1, 1); cd -= T.DT; i.jump = true
				if p.p.y - (g[2].y + g[2].H) < 2.2 and cd <= 0 and p.p.y > g[2].y + g[2].H: i.y = -1.0 if n % 3 == 0 else 0.0; i.hit = true; cd = 0.24 + r.randf() * late
				g[2].hp = 1450; g[2].stg = 0; g[2].rage = 0; g[2].st = "still"; g[2].top.on = true; i = edges(i, last); last = i; p.tick(i, T.DT); t += T.DT
				for e in g[0].events: if e.type == "boss_hit": n += 1
				g[0].events.clear()
			res.append(n)
		res.sort(); print("in the air, up to %.2f s late: blows before he touches anything: worst %d, median %d, best %d" % [late, res[0], res[12], res[-1]])
