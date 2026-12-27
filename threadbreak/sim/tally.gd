extends RefCounted
# WHAT HAPPENED IN A FIGHT, counted from the events the rules put out. Nothing here changes the game, nothing leaves the device, and nobody's name is in it.
# It can say what was used and what was not. It cannot say whether it was fun: for that somebody has to be asked (docs/PLAYTESTING.md)
const T := preload("res://sim/tune.gd")
var q := {}; var last_hit := 0.0; var last_ring = null; var ring_t := 9.0; var phase := 0
func _init() -> void: clear()
func clear() -> void:
	q = {"time": 0.0, "won": false, "tries": 1, "hearts": T.HEARTS, "beast_left": 1.0, "phase": 1, "blows": {}, "hurt": {}, "beast": {}, "parts": [], "ropes": [], "finish": {}, "chains": {}, "chain_best": 0, "chain_ways": {}, "release": [0, 0, 0, 0], "catch": 0, "switch": 0, "tie": 0, "tie_no": 0, "guard": 0, "slip": 0, "clank": 0, "steal": 0, "bolt_back": 0, "trip": 0, "fall": 0, "gear": {}, "over": 0, "choke": 0, "unbound": 0, "feats": {}, "saved": 0.0, "spent": 0.0, "air": 0.0, "speed": 0.0, "top": 0.0, "flow": 0.0, "flow_best": 0, "open": 0.0, "wait": 0.0, "waits": 0}
	last_hit = 0; last_ring = null; ring_t = 9; phase = 0
func _add(d: Dictionary, k: String, v = 1) -> void: d[k] = d.get(k, 0) + v
func tick(dt: float, pl, b) -> void:
	if not b.on or pl.dead: return
	q.time += dt; q.air += dt * float(not pl.ground); q.speed += dt * pl.v.length(); q.top = maxf(q.top, pl.v.length()); q.flow += dt * pl.flow; q.flow_best = maxi(q.flow_best, pl.flow); q.open += dt * float(b.open()); ring_t += dt; q.hearts = pl.hearts; q.beast_left = b.hp / b.HP; q.phase = b.phase + 1
	if q.time - last_hit > q.wait: q.wait = q.time - last_hit
func take(e: Dictionary) -> void:
	match e.type:
		"swing":
			if not q.blows.has(e.id): q.blows[e.id] = {"n": 0, "hit": 0, "dmg": 0.0}
			q.blows[e.id].n += 1
		"boss_hit":
			if q.time - last_hit > 3.0: q.waits += 1
			last_hit = q.time; if not q.blows.has(e.why): q.blows[e.why] = {"n": 0, "hit": 0, "dmg": 0.0}
			q.blows[e.why].hit += 1; q.blows[e.why].dmg += e.dmg
		"clank": last_hit = q.time; _add(q, "clank")
		"hurt": _add(q.hurt, e.why)
		"tell": _add(q.beast, e.k); if e.k == "over": q.over += 1
		"cut_rope": q.ropes.append([e.i, snappedf(q.time, 0.1), e.why])
		"part_off": q.parts.append([e.k, snappedf(q.time, 0.1), e.why])
		"finish": _add(q.finish, e.k)
		"chain_done": _add(q.chains, str(e.n)); q.chain_best = maxi(q.chain_best, e.n); _add(q.chain_ways, " > ".join(PackedStringArray(e.steps)))
		"let_go": q.release[e.tier] += 1
		"catch":
			q.catch += 1; if last_ring != null and last_ring != e.a and ring_t < 1.2: q.switch += 1
			last_ring = e.a; ring_t = 0.0
		"tie", "tie_no", "guard", "slip", "steal", "trip", "fall", "choke", "unbound": q[e.type] += 1
		"parry": q.bolt_back += 1
		"gear": _add(q.gear, e.why)
		"feat": _add(q.feats, e.k)
		"bank": q.saved += e.n
		"spend": q.spent += e.n
		"boss_die": q.won = true; q.beast_left = 0.0
## the three knots a fight can earn (view/court.gd KNOTS): nothing hit him, quick, and every rope with another blow
func knots(quick: float) -> int:
	var by := {}; for r in q.ropes: by[r[2]] = true
	return int(q.hurt.is_empty() and q.tries == 1) + 2 * int(q.time < quick and q.tries == 1) + 4 * int(q.ropes.size() == 3 and by.size() == 3)
## numbers a person can read, and the same as rows
func sum() -> Dictionary:
	var o := q.duplicate(true); var t: float = maxf(0.1, q.time); o.speed = snappedf(q.speed / t, 0.1); o.flow = snappedf(q.flow / t, 0.1); o.air = snappedf(q.air / t, 0.01); o.open = snappedf(q.open / t, 0.01); o.top = snappedf(q.top, 0.1); o.time = snappedf(t, 0.1); o.wait = snappedf(q.wait, 0.1); o.saved = roundf(q.saved); o.spent = roundf(q.spent); o.beast_left = snappedf(q.beast_left, 0.01)
	var all := 0.0; for k in q.blows: all += q.blows[k].dmg
	for k in o.blows: o.blows[k].dmg = roundf(o.blows[k].dmg); o.blows[k].share = snappedf(q.blows[k].dmg / maxf(1.0, all), 0.01)
	o["kinds"] = q.blows.keys().filter(func(k): return q.blows[k].n > 0 and q.blows[k].hit > 0).size(); return o
func json() -> String: return JSON.stringify(sum(), "\t")
func csv() -> String:
	var l := ["what,which,value"]; var s := sum(); var keys := s.keys(); keys.sort()
	for k in keys:
		if s[k] is Dictionary:
			for z in s[k]: l.append("%s,%s,%s" % [k, str(z).replace(",", " "), str(s[k][z] if not s[k][z] is Dictionary else s[k][z].dmg).replace(",", " ")])
		elif s[k] is Array: l.append("%s,,%s" % [k, str(s[k]).replace(",", " ")])
		else: l.append("%s,,%s" % [k, str(s[k])])
	return "\n".join(PackedStringArray(l))
