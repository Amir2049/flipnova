extends RefCounted
# A PLAYER MADE OF RULES, for tests, pictures and the title: he presses the same buttons as a thumb. `react` = how late he sees things (s). He is not a person: he says that the way can be walked, not that it is fun.
const T := preload("res://sim/tune.gd")
const K := preload("res://sim/attacks.gd")
## how he likes to fight: air = swings and blows from above; ground = stands his ground, meets the horns, heavy blows; thread = traps, slingshots, the horns as a ring; mix = the air, and the blade when the horns come
var style := "mix"
var off := 0.0; var seen_n := -1; var threat := ""; var winding := 0.0; var aired := 0.0; var quiet := 0.0
var w; var pl; var b
var react := 0.2
var hist := []
var hold := false; var stay := false
var last := {}
var hop := 0.0
var rng := RandomNumberGenerator.new()
var zipd := 0.0; var held_t := 0.0
var cd := 0.0; var slackt := 0.0
func input(dt: float) -> Dictionary:
	hop = maxf(0, hop - dt); cd = maxf(0, cd - dt); zipd = maxf(0, zipd - dt)
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}
	if pl.dead: return _edge(i)
	if b and b.on:
		var was: String = style; if w.king and b.limbs.any(func(l): return l.frayed and not l.cut): style = "thread"      # 14.0: his last thread wants a blow from the swing
		_fight(i); style = was
	elif b and b.hp <= 0: pass
	else: _run(i)
	return _edge(i)
func _edge(i: Dictionary) -> Dictionary:
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i[k] and not last.get(k, false)
	last = i; return i
func _run(i: Dictionary) -> void:
	var p: Vector2 = pl.p; var s = w.stays.next(p.x); if s and pl.lift_t <= 0 and s.x - p.x < 2.2 and s.x - p.x > -1.0 and p.y > s.y0 and (pl.hit_t < 0 or pl.hit_done): i.hit = not last.get("hit", false)      # his rope: cut it
	if w.props and _things(i, p): i.jump = i.jump or hop > 0; return
	if _strong(i): i.jump = i.jump or hop > 0; return
	if stay and pl.a == null:      # --show: he does not leave a place before everybody there is done
		var q = null; for z in w.puppets.alive(): if z.st != "come" and absf(z.p.x - p.x) < 24.0 and absf(z.p.y - p.y) < 12.0 and (q == null or absf(z.p.x - p.x) < absf(q.p.x - p.x)): q = z
		if q and absf(q.p.x - p.x) > 7.5: i.x = signf(q.p.x - p.x); if pl.ground and w.solid_at(Vector2(p.x + 0.9 * i.x, p.y - 0.3)) and cd <= 0: hop = 0.3; cd = 0.45
		if q and absf(q.p.x - p.x) > 7.5: i.jump = hop > 0; return
	i.x = 1.0; if _meet(i, 9.0): i.jump = i.jump or hop > 0; return
	if w.j and _way(i, p): return
	if w.stage and w.stage.on and p.x > w.Stage.X0 and p.x < w.Stage.X0 + 308.0 and _behind(i, p, p.x - w.Stage.X0): i.jump = i.jump or hop > 0; return
	if pl.ground:
		var front: float = w.floor_under(p.x + pl.v.x * 0.07 + 0.5, p.y - T.HY + 0.6)
		if front < p.y - T.HY - 1.0: hop = 0.28
		held_t = held_t + T.DT if last.get("jump", false) else 0.0; if held_t > 0.5: hop = 0.0      # held against a wall it does nothing: let go and press again
		if w.solid_at(Vector2(p.x + 0.9, p.y - 0.3)) and cd <= 0: hop = 0.3; cd = 0.45
	i.jump = hop > 0
	if p.x > 98 and p.x < 104.5 and p.y < 13.7:      # the slingshot
		if p.x > 100.8 and p.y < 7 and pl.ground: i.x = -1.0; return
		if pl.a: i.thread = true; i.dash = not last.get("dash", false); return
		if not pl.ground and pl.v.y < 9 and pl.aim: i.thread = true
		return
	if p.x > 95 and p.x < 98.7 and p.y > 4.2 and pl.ground and cd <= 0: hop = 0.3; cd = 0.45
	if pl.a:
		i.thread = true; var n: Vector2 = p - pl.a.p; if pl.v.length() < 1.5: slackt += T.DT; if slackt > (0.4 if pl.a.p.x > 60 else 0.8): slackt = 0; i.dash = true      # hangs against a wall: slingshot up
		if n.x > 0 and atan2(n.x, -n.y) > 0.72 and pl.v.x > 2: i.thread = false
	elif not pl.ground and pl.aim and pl.aim.p.x > p.x - 1.0 and pl.v.y < 6 and (w.floor_under(p.x + 3.0, p.y) < p.y - 7 or p.y < pl.stood - 0.5): i.thread = true
## 15.0: the things of his plays (sim/props.gd): what lies in his way is used, what comes at him goes back
var gun_t := 0.0
func _things(i: Dictionary, p: Vector2) -> bool:
	var g = w.props; var fresh_: bool = not last.get("hit", false); var feet := p.y - T.HY
	if g.inside:
		gun_t += T.DT; var z = g.inside; i.x = 1.0; i.hit = fresh_ and gun_t > 0.3 + react and (z.to != Vector2.INF or w.strong.q == null or absf(z.a - 24.0) < 5.0); return true
	gun_t = 0.0; if pl.lift_t > 0 or pl.dead: return false
	if pl.flung > 0.0: i.x = 1.0; return true
	for z in g.things:
		var d: float = z.p.x - p.x
		if z.kind == "ball" and not z.ours and absf(z.p.y - p.y) < 1.8 and absf(d) < 8.0 and z.v.x * d < 0:
			i.x = 0.4 * signf(d) if absf(d) > 4.6 else 0.0; i.hit = absf(d) < 2.4 + 0.4 + absf(z.v.x) * 0.06 and fresh_ and (pl.hit_t < 0 or pl.hit_done); return true
		if z.kind == "keg" and z.st in ["lit", "lob"] and absf(d) < 5.5 and absf(z.p.y - p.y) < 2.2:
			if z.st == "lob" and z.t < 0.9 or z.t < react and z.st == "lit": i.x = 0.0; return true
			i.x = signf(d) if absf(d) > 2.2 else signf(d) * 0.1; i.hit = absf(d) < 2.7 and fresh_; return true
	if not pl.ground and pl.a == null:      # over a wind: the scarf, straight on
		for o in g.winds: if p.x > o.r.position.x - 5.0 and p.x < o.r.end.x + 5.5 and (p.y < o.r.end.y - 1.5 or pl.cl.wings) and p.y > -46.0: i.x = 1.0; i.jump = hop > 0 or pl.cl.wings or not last.get("jump", false); return true
	if not pl.ground: return false
	for z in g.things:
		var d: float = z.p.x - p.x; if absf(z.p.y - z.r - feet) > 1.2 or pl.a: continue
		if z.kind in ["ball", "keg"] and z.st == "rest" and not z.hall and d > -0.2 and d < 6.0 and (w.puppets.busy() == false or d < 2.0) and (g.walls.any(func(c): return c.on and c.r.position.x > p.x and c.r.position.x - p.x < 34.0) or w.puppets.alive().any(func(q): return q.p.x > z.p.x and q.p.x - z.p.x < 14.0) or w.strong.q and w.strong.q.p.x > z.p.x and w.strong.q.p.x - z.p.x < 11.0):
			i.x = 1.0 if d > 1.9 else 0.0; pl.face = 1.0 if d > 0 else pl.face; i.hit = d < 2.3 and fresh_ and (pl.hit_t < 0 or pl.hit_done); return true
		if z.kind == "fan" and z.t > g.N.fan and d > -0.6 and d < 5.0 and w.puppets.alive().any(func(q): return q.kind != "acro" and q.p.x - z.p.x > 1.5 and q.p.x - z.p.x < 15.0): i.x = 1.0 if d > 1.4 else 0.0; i.hit = d < 2.0 and fresh_; return true
		if z.kind == "cannon" and z.to != Vector2.INF and w.strong.q == null and absf(d) < 5.0: i.x = signf(d) if absf(d) > 0.5 else 0.0; if absf(d) < 1.6 and cd <= 0: hop = 0.3; cd = 0.9
		if z.kind == "cannon" and z.to != Vector2.INF and w.strong.q == null and absf(d) < 5.0: return true
	for o in g.ships:      # the ship: on it, to the middle, and he waits
		var r: Rect2 = o.s.r; var on: bool = pl.ground_s == o.s
		if o.st != "aground" and on: if w.puppets.alive().is_empty(): var m: float = r.get_center().x + 1.0 - p.x; i.x = signf(m) if absf(m) > 0.8 else 0.0; return true
		if o.st == "sail" and not on and p.x > r.position.x - 24.0 and p.x < r.position.x: i.x = 0.0; return true      # it comes back
	if p.x > -522.5 and p.x < -507.0 and pl.ground_s and pl.ground_s.deck:      # wave to wave
		i.x = 1.0; if p.x > pl.ground_s.r.end.x - 1.1 and cd <= 0: hop = 0.34; cd = 0.6
		return true
	return false
## 4.0: what he does with them, one after the other: thrown, over the shoulder, reeled in, up with him or his string taken, sewn up, the reel, low, and the plain chain in between
var tricks := ["hurl", "swing", "chain", "hook", "slam", "yoyo", "up", "sew", "chain", "reel_in", "trip", "world", "hurl", "meteor"]; var trick := ""; var trick_n := 0; var trick_t := 0.0; var after := 0.0
func _trick(i: Dictionary, q) -> bool:
	var p: Vector2 = pl.p; var wv = pl.wv; trick_t += T.DT; after = maxf(0, after - T.DT)
	if wv.q:
		i.thread = true; var far := signf(wv.q.p.x - p.x); var to = _other(wv.q); var aim_ := far if to == null else signf(to.x - p.x); i.x = aim_
		match trick:
			"slam": if wv.t > 0.35 and not last.get("hit", false): i.hit = true
			"reel_in": if wv.t > 0.35 and not last.get("dash", false): i.dash = true
			"up": if wv.t > (0.3 if wv.q.hp <= float(w.puppets.life(wv.q.kind)) * wv.W.weak else 0.6) and not last.get("jump", false): i.jump = true; after = 1.1; _done()
			_: i.thread = wv.t < 0.85; if to and absf(to.y - p.y) > 1.5: i.y = clampf((to.y - p.y) / 6.0, -1, 1)
		return true
	if after > 0: return false      # tossed: now the blows in the air
	if trick == "" or trick_t > 2.6: trick = tricks[trick_n % tricks.size()]; trick_n += 1; trick_t = 0.0; winding = 0.0
	if w.puppets.list.any(func(z): return z.st in ["cut", "fall"] or z.st == "tell" and z.t > react) and winding <= 0: return false      # first what comes
	var d: float = q.p.x - p.x; if absf(q.p.y - p.y) > 2.6 or q.kind in ["hang", "shield"] and trick != "sew": return false
	match trick:
		"hurl", "slam", "reel_in", "up":
			if pl.prey and pl.tbuf <= 0 and not last.get("thread", false): i.thread = true
			i.x = signf(d) if absf(d) > 2.6 else 0.0; return true
		"yoyo", "world":
			if absf(d) > 5.5 and winding <= 0: i.x = signf(d); return true
			winding += T.DT; i.hit = winding < K.HOLD + (K.FULL + 0.05 if trick == "yoyo" else 0.2); i.x = signf(d) * 0.4 if pl.ground else 0.0; i.y = 1.0 if trick == "world" else 0.0; if not i.hit: _done()
			return true
		"meteor":
			if pl.ground and cd <= 0 and winding <= 0: hop = 0.34; cd = 0.6; return true
			if winding > 0 or not pl.ground: winding += T.DT; i.hit = winding < K.HOLD + 0.12; i.y = -1.0; i.x = signf(d) if absf(d) > 0.8 else 0.0; if not i.hit: _done()
			return true
		"trip":
			if absf(d) > 2.4: i.x = signf(d); return true
			if pl.hit_t < 0: i.y = -1.0; i.x = signf(d) * 0.4; i.hit = not last.get("hit", false); if i.hit: _done()
			return true
		"sew":
			if not wv.sewn.is_empty(): i.hit = wv.ripe() and pl.dash_t <= 0 and not last.get("hit", false); return true
			if absf(d) > 4.2: i.x = signf(d)
			else: i.x = signf(d); i.dash = pl.dash_ok and pl.dash_cd <= 0 and not last.get("dash", false)
			return true
	return false
## 14.0: what hangs on the rope. true = these buttons are it
var ring_t := 0.0; var strung := 0; var bell := 0
func _rope(i: Dictionary, near) -> bool:
	var p: Vector2 = pl.p; var ro = pl.wv.rope; var fresh_: bool = not last.get("hit", false)
	if pl.a and pl.a.kind == "ring" and not (b and b.on):
		ring_t += T.DT; i.thread = true; var far: float = near.p.x - p.x; i.x = signf(far) if absf(far) > 0.5 else signf(pl.v.x)
		if ro.ball: i.hit = ro.ball_t > 0.45 + react and fresh_; return true
		if ro.dive: return true
		if ro.prey() != null and pl.v.length() > 7.0 and pl.hit_t < 0: i.hit = fresh_; return true
		if ring_t > 0.5 and absf(far) < 3.2 and p.y - near.p.y > 1.0 and near.kind != "acro" and ro.room() and pl.hit_t < 0: i.x = 0.0; i.y = -1.0; i.hit = fresh_; bell += int(i.hit); return true
		if ring_t > 2.6: i.thread = false; ring_t = 0.0
		return true
	ring_t = 0.0; if pl.a or pl.wv.q and trick != "ripe": return false
	if pl.wv.q:      # who was limp: up to the ring every other time, else at somebody
		var up_: bool = strung % 2 == 1 and pl.wv.rope.ring_for(Vector2(0.0, 1.0)) != null; i.thread = pl.wv.t < 0.28; var to = _other(pl.wv.q); i.y = 1.0 if up_ else 0.0; i.x = 0.0 if up_ or to == null else signf(to.x - p.x)
		if not i.thread: strung += 1; trick = ""
		return true
	if w.puppets.list.any(func(z): return z.st in ["cut", "fall"] or z.st == "tell" and z.t > react): return false
	var limp = null; var acro = null; var shield = null
	for z in w.puppets.alive():
		if absf(z.p.x - p.x) > 12.0 or absf(z.p.y - p.y) > 9.0: continue
		if z.ripe > 0.35 and z.st in ["ripe", "hurt", "down"] and (limp == null or absf(z.p.x - p.x) < absf(limp.p.x - p.x)): limp = z
		if z.kind == "acro": acro = z
		if z.kind == "shield" and z.st in ["wait", "tell"]: shield = z
	if limp:
		var d: float = limp.p.x - p.x; i.x = signf(d) if absf(d) > 2.2 else signf(d) * 0.1; trick = "ripe"; trick_t = 0.0
		if absf(d) < 4.2 and pl.prey == limp and not last.get("thread", false): i.thread = true
		return true
	if trick == "ripe": trick = ""
	if shield and absf(shield.p.x - p.x) < 9.0 and shield == near:
		var d: float = shield.p.x - p.x; i.x = signf(d) if absf(d) > 3.4 else 0.0; if pl.prey == shield and not last.get("thread", false): i.thread = true; trick = "hurl"; trick_t = 0.0
		return true
	var kick = acro if acro and w.puppets.alive().size() <= 2 else near if trick == "hook" and absf(near.p.x - p.x) > 3.2 and absf(near.p.x - p.x) < 9.0 else null
	if kick:
		var d: float = kick.p.x - p.x; i.x = signf(d)
		if pl.ground:
			if absf(d) < 7.5 and cd <= 0: hop = 0.3; cd = 0.7
		elif ro.far_one(Vector2(signf(d), 0.0)) != null and pl.v.y < 9.0 and pl.hit_t < 0:
			i.hit = fresh_; if i.hit and trick == "hook": trick = ""
		return true
	if trick == "swing" and pl.aim and pl.aim.kind == "ring" and pl.prey == null and pl.aim.p.y - p.y < 11.0 and not (b and b.on): i.thread = not last.get("thread", false); i.x = signf(near.p.x - p.x); trick = ""; return true
	return false
func _done() -> void: trick = ""; winding = 0.0
## whom he throws him at: the king when he is there, else another one
func _other(z):
	if b and b.on and b.hp > 0: return b.cur.p + Vector2(0, 1.0)
	var best = null; for o in w.puppets.alive(): if o != z and o.st != "come" and absf(o.p.x - pl.p.x) < 14.0 and (best == null or absf(o.p.x - pl.p.x) < absf(best.x - pl.p.x)): best = o.p
	return best
## one of the king's small puppets is near: out of what comes, then at it. react late like for everything else
var pup_t := 0.0; var pup_st := ""
func _meet(i: Dictionary, far: float) -> bool:
	var p: Vector2 = pl.p; var q = null; for z in w.puppets.alive(): if z.st != "come" and absf(z.p.y - p.y) < 7.5 and absf(z.p.x - p.x) < far and (q == null or absf(z.p.x - p.x) < absf(q.p.x - p.x)): q = z
	if q == null: return false
	if w.has("hold") and pl.wv.on() and _rope(i, q): return true
	if pl.a:
		if b and b.on and absf(q.p.x - p.x) < 7.0 and not w.puppets.busy(): i.x = signf(q.p.x - p.x); return true      # down to them
		return false
	if pl.wv.on() and style != "ground" and _trick(i, q): return true
	for z in w.puppets.list: if z.st in ["tell", "cut", "fall"]: q = z
	var key := "%d%s" % [q.id, q.st]; pup_t = pup_t + T.DT if key == pup_st else 0.0; pup_st = key; var d: float = q.p.x - p.x; var seen_: bool = pup_t > react; i.x = 0.0
	if q.kind == "drop" and q.st in ["tell", "fall"] and seen_:
		if absf(d) < 2.4: i.x = -signf(d) if absf(d) > 0.1 else -1.0
		return true
	if q.kind == "hang": return false
	if q.kind == "shield":      # not from the front: over it, or when its shield is down
		var behind: bool = d * q.face > 0; if q.st in ["tell", "bash"] and not behind: i.x = -signf(d) if absf(d) < 3.6 else 0.0; return true
		if behind or q.st in ["rest", "open", "hurt"]:
			i.x = signf(d) if absf(d) > 1.9 else 0.0; if absf(d) < 2.9 and (pl.hit_t < 0 or pl.hit_done): i.hit = not last.get("hit", false)
		elif absf(d) > 3.4: i.x = signf(d)
		elif seen_ and pl.ground and cd <= 0 and (rings or q.t > 1.5): hop = 0.35; cd = 1.4; i.x = signf(d)
		elif not pl.ground: i.x = signf(d)
		return true
	if q.st == "cut" and d * q.face < 0:
		if style in ["ground", "mix"]: i.hit = absf(d) < 1.15 + 0.4 + w.puppets.N.cut_v * 0.085 and pl.alone > K.FRESH and not last.get("hit", false)
		elif pl.ground: hop = 0.3
		return true
	if q.kind == "drop" and q.st in ["wait", "come", "lift", "hurt"] and q.p.y - p.y > 2.0:
		if style in ["air", "thread"] and pl.ground and cd <= 0 and absf(d) < 2.5: hop = 0.3; cd = 0.8
		if absf(d) > 0.6: i.x = signf(d) * 0.6
		if pl._near(q.rect()).distance_to(p) < 2.2 and (pl.hit_t < 0 or pl.hit_done): i.y = 1.0; i.hit = not last.get("hit", false)
		return true
	if absf(d) > 2.3: i.x = signf(d)
	if absf(d) < 2.9 and (pl.hit_t < 0 or pl.hit_done): i.hit = not last.get("hit", false)
	return true
## 13.0: a strong one. Out of what comes, in when he rests, and when he kneels: up with him on the thread
var slack := 0.0; var s_t := 0.0; var s_key := ""; var spun := 0
func _strong(i: Dictionary) -> bool:
	var s = w.strong; if s == null or s.q == null: return false
	var p: Vector2 = pl.p; var z = s.q; var wv = pl.wv; var d: float = z.p.x - p.x; var key := "%s%s%d" % [z.st, s.move, s.more]; s_t = s_t + T.DT if key == s_key else 0.0; s_key = key; var knows: bool = s_t > react; i.x = 0.0
	if wv.q:
		i.x = signf(d) if wv.q != z else (1.0 if s.at.x1 - p.x < p.x - s.at.x0 else -1.0)
		if wv.q == z:
			i.thread = wv.t < 1.0; if spun % 3 == 1 and wv.t > 0.5: i.hit = not last.get("hit", false)
		else:
			i.thread = wv.t < 0.9 and not (z.st in ["tell", "live"] and knows); if absf(d) < 4.5 and z.st in ["rest", "dazed"] and wv.t > 0.4: i.hit = not last.get("hit", false)
		return true
	for v in s.waves: if (p.x - v.x) * v.d > 0 and absf(p.x - v.x) < 3.4 and pl.ground: hop = 0.25
	for v in s.pins: if not v.ours and (p.x - v.p.x) * v.v.x > 0 and absf(p.x - v.p.x) < 3.6 and pl.ground: hop = 0.3
	if z.st == "open":
		if absf(d) > 3.4: i.x = signf(d); return true
		if pl.prey == z and not last.get("thread", false): i.thread = true; spun += 1
		elif pl.ground: i.x = signf(d) * 0.4; i.thread = last.get("thread", false) and pl.tbuf > 0
		return true
	if z.st in ["tell", "live"] and not knows: return true
	if z.st in ["tell", "live"]:
		var need: float = s._need(); var left: float = need - z.t if z.st == "tell" else 0.0
		match s.move:
			"smash":
				var hx: float = z.p.x + z.face * 2.9; if z.st == "tell" and absf(p.x - hx) < 2.6: i.x = (signf(p.x - z.p.x) if p.x > s.at.x0 + 2.5 and p.x < s.at.x1 - 2.5 else -signf(p.x - z.p.x))
				if (z.st == "live" or left < slack) and pl.ground: hop = 0.3
			"swat": if d * z.face < 0 and absf(d) < 4.9: i.hit = left < 0.07 + slack and pl.alone > K.FRESH and not last.get("hit", false)
			"ram": if d * z.face < 0 and z.st == "live" and absf(d) < 3.4 + slack * 17.0 and pl.dash_ok and pl.dash_cd <= 0: i.x = signf(d); i.dash = not last.get("dash", false)
			"twirl" when slack > 0.0: if d * z.face < 0 and pl.ground and left + maxf(0.0, absf(d) - 1.4) / s.N.twirl < 0.17 + slack: hop = 0.34      # who is slow jumps over her, and jumps early
			"twirl": if d * z.face < 0 and absf(d) < (3.0 + slack * 12.5 if z.st == "live" else 2.0) and (z.st == "live" or left < 0.05 + slack): i.hit = pl.alone > K.FRESH and not last.get("hit", false); if pl.alone <= K.FRESH and pl.ground and absf(d) < 2.6: hop = 0.3
			"leap": if absf(p.x - s.to_x) < 1.9: i.x = -1.0 if p.x < s.to_x and p.x > s.at.x0 + 2 or p.x > s.at.x1 - 2 else 1.0
		return true
	var man = null; for y in s._men(): if y.st != "come" and absf(y.p.x - p.x) < 9.0 and (man == null or absf(y.p.x - p.x) < absf(man.p.x - p.x)): man = y
	if man:      # one of his men: the best thing to throw at him
		if man.st in ["tell", "cut"]: i.hit = man.st == "cut" and (p.x - man.p.x) * man.face > 0 and absf(man.p.x - p.x) < 3.4 and pl.alone > K.FRESH and not last.get("hit", false)
		elif absf(man.p.x - p.x) > 3.4: i.x = signf(man.p.x - p.x)
		elif pl.prey and pl.prey != z and z.st not in ["tell", "live"] and pl.tbuf <= 0 and not last.get("thread", false): i.thread = true
		if man.st in ["tell", "cut"] or i.thread or absf(man.p.x - p.x) > 3.4: return true
	var soft: bool = z.st in ["rest", "dazed"]; var near: float = z.half.x + (1.9 if soft else 4.2); if absf(d) > near: i.x = signf(d)
	elif not soft and absf(d) < near - 1.2: i.x = -signf(d) * 0.7
	if soft and absf(d) < z.half.x + 2.4 and (pl.hit_t < 0 or pl.hit_done): i.hit = not last.get("hit", false)
	return true
## behind the stage. rings = the high way (what moves carries him), else the low one
func _step_up(i: Dictionary, p: Vector2, to: float) -> void:
	var feet := p.y - T.HY; var best = null; for s in w.solids: if s.on and s.kind == "thin" and s.r.end.y > feet + 0.4 and s.r.end.y < feet + 2.6 and absf(s.r.get_center().x - p.x) < 11.0 and not s.hid and (best == null or s.r.end.y < best.r.end.y): best = s
	if best == null:
		i.x = signf(to - p.x); if pl.ground and cd <= 0 and (w.solid_at(Vector2(p.x + 0.9 * i.x, p.y - 0.3)) or pl.ground_s and pl.ground_s.kind == "thin" and p.x > pl.ground_s.r.end.x - 0.8): hop = 0.34; cd = 0.55
		return
	var d: float = best.r.get_center().x - p.x; i.x = signf(d) if absf(d) > 0.4 else 0.0; if pl.ground and absf(d) < best.r.size.x / 2 + 0.6 and cd <= 0: hop = 0.34; cd = 0.55
func _ride_on(i: Dictionary, on: bool, out: Vector2) -> void: i.thread = on; i.x = out.x; i.y = out.y      # he points while he is carried, as a player does: the way out is drawn
func _behind(i: Dictionary, p: Vector2, u: float) -> bool:
	var g = w.stage; var feet := p.y - T.HY; var k = w.foe; var a = pl.a
	if a and a.wrist or a and pl.riding:      # carried: he lets go when the end comes near
		var end := 44.0 if u < 60 else 147.0 if u < 160 else 256.0; _ride_on(i, u < end - 4.0 and pl.ride_t < 0.1, Vector2(0.8, 0.6) if u < 100 or u > 200 else Vector2(0.45, 1.0)); return true
	if a: i.thread = true; i.x = 1.0; var n: Vector2 = p - a.p; if n.x > 0 and (pl.v.x > 2 or a.kind == "relay") and atan2(n.x, -n.y) > 0.6: i.thread = false; i.y = 0.5
	if a: return true
	if rings:      # the high way
		if not pl.ground and pl.aim and (pl.aim.wrist or pl.aim.kind == "relay") and (pl.aim.kind != "relay" or pl.aim.p.x > p.x) and (u < 40 or u > 66 and u < 86 or u > 100 and u < 146 or u > 232 and u < 256): i.thread = true; i.x = 1.0; return true
		for c in g.carts: if c.p.x > w.Stage.X0 and absf(c.p.x - p.x) < 8.0 and feet > 3.5 and u < 262 and (u < 16 or u > 232 and u < 245):
			i.x = signf(c.p.x - p.x) if absf(c.p.x - p.x) > 1.5 else 0.0; if c.st in ["tell", "go"] and c.to > 0 and pl.ground and cd <= 0: hop = 0.3; cd = 0.6
			return true
		if u > 62 and u < 66 and pl.ground and cd <= 0 and u > 64.5: hop = 0.3; cd = 0.5
		if pl.ground and u > 104 and u < 149 and feet > 8:      # board to board
			if k and k.guest and k.st in ["tell_sweep"]: i.x = 0.0; return true
			if k and k.guest and k.st == "sweep" and p.x - k.cur.p.x < 9.0 and p.x > k.cur.p.x and cd <= 0: hop = 0.3; cd = 0.5
			if pl.ground_s and p.x > pl.ground_s.r.end.x - 0.9 and cd <= 0: hop = 0.34; cd = 0.4
			return true
	elif k and k.guest and k.st == "sweep" and feet > 8 and u > 100 and p.x - k.cur.p.x < 6.0 and p.x > k.cur.p.x and pl.ground and cd <= 0: hop = 0.34; cd = 0.5
	if u > 34 and u < 42 and feet < 3.9 or u > 78 and u < 86 and feet < 8.9 or u > 142.2 and u < 150 and feet < 8.9: _step_up(i, p, w.Stage.X0 + 43.0 if u < 60 else w.Stage.X0 + 88.0 if u < 100 else w.Stage.X0 + 152.0); return true
	if pl.line:      # on the rope: he slides, and jumps off before its end
		i.x = 1.0; if cd <= 0 and p.x > pl.line.b.p.x - 1.6: hop = 0.3; cd = 0.6
		return true
	if u > 150 and u < 163 and pl.ground and feet < 9.2 and was_up > 9.5: tries_ += 1
	was_up = feet if pl.ground else was_up
	if rings and tries_ < 4 and u > 150 and u < 163 and feet > 8.8 and feet < 14.9: _step_up(i, p, w.Stage.X0 + 160.0); return true
	if u > 257 and u < 273 and feet < 17.9:      # the lift
		var l = g.lifts[0]; var on: bool = pl.ground and pl.ground_s == l.s
		if not l.ours: i.x = signf(l.drum.get_center().x - 1.2 - p.x) if absf(l.drum.get_center().x - 1.2 - p.x) > 0.4 else 0.0; pl.face = 1.0; i.hit = i.x == 0.0 and not last.get("hit", false); return true
		if on: i.x = signf(l.s.r.get_center().x - p.x) if absf(l.s.r.get_center().x - p.x) > 0.6 else 0.0; return true
		if l.st == "low" or u > 263.5:
			i.x = signf(l.s.r.get_center().x - p.x); if u > 263 and feet < 3.9 and l.st == "low" and cd <= 0: hop = 0.3; cd = 0.6
		else: i.x = 0.0
		return true
	if u > 284 and u < 304 and g.fall.st != "low":      # down with the stage: under the hands, out of the way of the head
		i.x = signf(w.Stage.X0 + 294.0 - p.x) if absf(w.Stage.X0 + 294.0 - p.x) > 1.0 else 0.0
		if k and k.guest and k.st in ["tell_chomp", "chomp"] and k.t > react: var d: float = p.x - k.cur.tx; i.x = 0.0 if absf(d) >= 4.2 else signf(d) if absf(d) > 0.1 else 1.0
		return true
	i.x = 1.0; if w.solid_at(Vector2(p.x + 0.9, p.y - 0.3)) and cd <= 0 and pl.ground: hop = 0.3; cd = 0.45
	return true
## the places of the journey that ask for more than running and swinging; false = the old rules do
var tries_ := 0; var was_up := 0.0      # a person gives the ropes up after four falls and takes the floor
var rings := false               # takes the short way up between the wheels
func _way(i: Dictionary, p: Vector2) -> bool:
	var j = w.j; var feet := p.y - T.HY; i.jump = hop > 0
	if p.x < -657 or pl.cl.wings and not pl.ground: _up(i, p, feet); return true
	if j.riding() and p.x > -190 and p.x < -48: _ride(i, p, j); return true
	if p.x > -10 and p.x < 27 and feet < j.TOP + 6:      # the presses: he waits in front until it lifts
		for q in j.presses:
			if p.x > q.x0 - 1.4 and p.x < q.x0 - 0.2: var u := fmod(w.time + q.at, q.every); var free: float = q.every - j.PRESS.tell - j.PRESS.down - j.PRESS.hold - j.PRESS.up; i.x = 1.0 if u < free - 0.35 + 0.3 else 0.0
		return true
	if p.x > 27 and p.x < 88 and feet < -31.5: return _climb(i, p, j)
	if p.x >= 88 and p.x < 104.2 and feet < 13:      # the furnace: thread, dash, thread, dash
		if pl.a: i.thread = true; i.dash = not last.get("dash", false); return true
		if pl.ground and cd <= 0 and p.x > 91: hop = 0.3; cd = 0.6
		if not pl.ground and pl.v.y < 9 and pl.aim: i.thread = true
		var up = null; for a in w.anchors: if a.p.x > 88 and a.p.x < 104 and a.p.y > p.y + 2.0 and (up == null or a.p.y < up.p.y): up = a
		i.x = signf(up.p.x - p.x) if up and absf(up.p.x - p.x) > 0.8 else 0.0; if p.y > 12.0: i.x = 1.0
		return true
	return false
## 12.1, the first part: pincushion to pincushion, up the wall, from wall to wall between the needles, down with the scarf
func _up(i: Dictionary, p: Vector2, feet: float) -> void:
	var fresh_: bool = not last.get("jump", false); i.x = 1.0
	if p.x > -742 and p.x < -704.5 and not pl.ground:      # over the pins: he steers for the next one
		var to = null; for s in w.j.pads: var c: float = s.r.get_center().x; if c > p.x - (1.4 if pl.v.y < 0 else 0.2) and (to == null or c < to): to = c
		if to != null and p.x > -731.5: i.x = clampf((to - p.x) / 1.2, -1, 1); i.jump = false; return
	if p.x > -694.0 and p.x < -683.6 and feet < -10.5:      # between the walls: JUMP each time he touches, and he waits below a needle that is out
		var stop := false; for q in w.j.needles: if q.y > p.y and q.y < p.y + 4.2 and q.st in ["tell", "out", "stay"]: stop = true
		if p.x < -688.3 and feet < -27: i.x = 1.0; return
		if pl.ground:
			i.x = 1.0; if feet > -12.0 and p.x > -689.2 and cd <= 0: hop = 0.3; cd = 0.6
			if p.x > -685.6 and not stop and cd <= 0: hop = 0.25; cd = 0.6
		elif pl.cl.side != 0:
			var over: bool = pl.cl.on_s.r.end.y - p.y < 1.6; i.x = pl.cl.side if over else 0.0; i.jump = not over and not stop and fresh_
			return
		else: i.x = pl.cl.kick_d if pl.cl.flew > 0 else 1.0
		i.jump = hop > 0; return
	if p.x > -676.3 and not pl.ground and pl.v.y < -2: i.jump = pl.cl.wings or fresh_; return      # the long way down
	if pl.ground:
		for s in w.j.pads: var d: float = s.r.position.x - p.x; if d > 0 and d < 1.6 and s.r.end.y > feet + 0.3 and cd <= 0: hop = 0.22; cd = 0.5
		var front: float = w.floor_under(p.x + pl.v.x * 0.07 + 0.5, feet + 0.6); if front < feet - 1.0 and p.x < -700: hop = 0.3
		if w.solid_at(Vector2(p.x + 0.9, p.y - 0.3)) and cd <= 0: hop = 0.3; cd = 0.45
	i.jump = hop > 0
## on the train: over the low ones, under the high ones, and never on the car it is about to eat
func _ride(i: Dictionary, p: Vector2, j) -> void:
	var here := 0; for k in j.CARS.size(): if p.x > j.CARS[k][0] - 0.3: here = k
	var c: Array = j.CARS[here]; var go: bool = c[2] - j.t < 5.0; var goal: float = c[1] if go else minf(c[1] - 5.0, c[0] + 8.0); i.x = 1.0 if go or p.x < goal - 0.4 else 0.0
	if pl.a: var n: Vector2 = p - pl.a.p; i.x = 1.0; i.thread = not (n.x > 0 and atan2(n.x, -n.y) > 0.72 and pl.v.x > 2)
	elif not pl.ground and here == 3 and p.x > c[1] + 0.5 and pl.aim: i.thread = true
	if pl.ground:
		for q in j.arms():
			var gap: float = q[0].position.x - p.x; if gap < -0.5: continue
			if q[1] == "low" and gap < 5.2 + pl.v.x * 0.2 and gap > 0: hop = 0.3
			if q[1] == "high" and gap < 16 and gap > -1 and p.x > c[1] - 4.0: i.x = 0.0      # a leap now would end in it
		if go and p.x > c[1] - 1.5 and i.x > 0: hop = 0.3
	elif pl.a == null and pl.v.y < -2.0 and pl.dash_ok and here < 6 and here != 3 and p.x > c[1] - 0.2 and p.x + pl.v.x * maxf(0.05, (p.y - T.HY - j.TOP) / 14.0) < j.CARS[here + 1][0] + 0.2: i.dash = not last.get("dash", false); i.x = 1.0      # too short: the dash carries him over
	if not j.slam.is_empty() and j.slam.st == "tell" and absf(p.x - j.slam.x) < 3.6 and pl.ground: i.x = 1.0; if j.slam.lock and pl.dash_ok: i.dash = not last.get("dash", false)
	i.jump = hop > 0
func _climb(i: Dictionary, p: Vector2, j) -> bool:
	if rings and p.x > 56:
		if pl.a: i.thread = true; i.dash = not last.get("dash", false); return true
		if pl.ground and cd <= 0: hop = 0.3; cd = 0.6
		if not pl.ground and pl.v.y < 9 and pl.aim: i.thread = true
		i.x = 1.0; if back: i.x = -1.0; i.thread = false; back = p.x > 60
		elif pl.ground and p.x > 78 and p.y < j.TOP + 3: back = true      # fallen: back to the first ring
		return true
	var feet := p.y - T.HY; var on = null; if pl.ground: for k in j.wheels: if pl.ground_s in k.plates: on = k
	var to = null; for k in j.wheels: if (k.c.x > p.x + 0.5 if on == null else k.c.x > on.c.x + 1) and to == null: to = k      # the next wheel to the right
	if on == null and pl.ground and feet < j.TOP + 1 and p.x > 46: to = j.wheels[1]      # fallen: back to the first one
	if on:      # ride over the top, step off where the next one comes up
		var next: bool = to != null and to.c.x - on.c.x < 13; i.x = 0.0
		var plate_x: float = pl.ground_s.r.get_center().x; if absf(p.x - plate_x) > 0.85: i.x = signf(plate_x - p.x)
		var best = null; if next: for s in to.plates: if s.r.get_center().x < to.c.x - to.r * 0.5 and s.r.end.y < feet + 1.6 and s.r.end.y > feet - 3.0 and absf(s.r.get_center().x - p.x) < 5.2: best = s
		if best or not next and p.x > on.c.x + 0.8: jump_to = best; i.x = 1.0; hop = 0.3
	elif not pl.ground:
		i.x = signf(jump_to.r.get_center().x - p.x) if jump_to and absf(jump_to.r.get_center().x - p.x) > 0.3 else 0.0 if jump_to else 1.0
	else:
		jump_to = null; if to == null: return false
		var at: float = to.c.x - to.r - 2.6; if to.c.x < 45: at = 29.2 if feet > j.TOP - 1 else 31.4
		i.x = signf(at - p.x) if absf(at - p.x) > 0.5 else 0.0
		if feet < j.TOP - 1 and to.c.x > 45 and p.x > 44.5: hop = 0.3      # out of the pit on the far side
		if i.x == 0.0: for s in to.plates: if s.r.get_center().x < to.c.x - to.r * 0.6 and s.r.end.y > feet - 0.6 and s.r.end.y < feet + 1.7: jump_to = s; hop = 0.3; i.x = 1.0
	i.jump = hop > 0; return true
var jump_to = null; var back := false
func _fight(i: Dictionary) -> void:
	hist.append([b.st, b.x, b.t, b.face, b.vx]); var lag := int(react / T.DT); if hist.size() > lag + 1: hist.pop_front()
	var see: Array = hist[0]; quiet = maxf(0, quiet - T.DT); falls = b.falls if see[0] == "stagger" and falls < 0 else -1 if see[0] != "stagger" else falls
	if falls >= 0 and style in ["mix", "weave"] and not b.fin and see[2] < 1.25: _last_blow(i, falls % 3); return
	if ending > 0: ending -= T.DT; i.hit = false
	if pl.free_t > 0 and style != "air" and pl.a == null and see[0] not in ["charge", "tell_gore", "gore", "tell_shake"] and absf(b.x - pl.p.x) < 11.0 and (pl.free_t < 5.0 or winding > 0): winding += T.DT; i.x = 0.0; i.hit = winding < K.HOLD + K.FULL + 0.12; winding = winding if i.hit else 0.0; return      # UNBOUND: wind up for the great one
	if style != "air" and _defend(i, see): return
	var how := style; if style == "mix": how = ["air", "ground", "thread"][int(b.fight_t / 6.0) % 3] if not b.soft() else "ground" if pl.ground else "air"
	match how:
		"ground": _ground(i, see)
		"thread": _tricks(i, see)
		"weave": _weave(i, see)
		_: _air(i, see)
	if quiet > 0: i.hit = false
var falls := -1; var ending := 0.0
## it lies there: 0 = POWER, 1 = EXTRACTION, 2 = MOMENTUM
func _last_blow(i: Dictionary, k: int) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var gap: float = absf(d) - b.HW; i.x = signf(d) if gap > 1.2 else 0.0
	match k:
		0: winding += T.DT; i.hit = winding < K.HOLD + K.FULL + 0.08 or gap > 2.4; if not i.hit: winding = 0.0
		1: i.thread = pl.a != null or pl.aim != null and pl.aim.boss; i.hit = pl.a != null and pl.a.boss and not last.get("hit", false) and pl.id != "grapple"; if pl.ground and pl.aim == null and gap < 6: i.x = -signf(d)
		2:
			if pl.ground: hop = 0.3
			i.jump = hop > 0; i.x = signf(d) if absf(d) > 0.5 else 0.0; if not pl.ground and pl.a == null and pl.fling <= 0 and pl.high < b.y + 8.5 and pl.v.y < 9 and pl.aim and not pl.aim.boss: i.thread = true; i.y = 1.0      # thread and DASH: straight up past the ring
			elif pl.a: i.thread = true; i.y = 1.0; i.dash = not last.get("dash", false)
			elif not pl.ground and pl.high - p.y > 1.2 and p.y > b.y + b.H + 0.2: i.y = -1.0; i.hit = pl.high - p.y > K.DIVE - 0.8 and absf(d) < b.HW + 0.4 and p.y < b.y + b.H + 4.0 and not last.get("hit", false)      # and down on it
## s until something the blade can meet arrives, as he reckons it from what he saw a moment ago; INF = nothing does
func _coming(see: Array) -> float:
	var p: Vector2 = pl.p; var d: float = p.x - b.x; var dist := absf(d)
	match see[0]:
		"tell_gore": if d * b.face > 0 and dist < b.HW + b.N.gore_w + 1.0 and p.y < b.y + 5.0: return b.n("tell_gore") - see[2] - react
		"tell_tail": if d * b.face < 0 and dist < b.HW + b.N.tail_w + 0.6 and p.y < b.y + 3.0: return b.n("tell_tail") - see[2] - react
		"charge": if d * see[3] > 0 and p.y < b.y + b.H: return (absf(p.x - see[1]) - b.HW - 0.1) / maxf(absf(see[4]), 12.0) - react
	return INF
## meets what comes at him, or gets out of the way of what cannot be met
func _defend(i: Dictionary, see: Array) -> bool:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var tc := _coming(see); var k: String = see[0]
	if k == "tell_shake" and absf(d) < 6.0 and p.y < b.y + 8:
		_away(i, see, d); return true
	if tc < INF and tc < 0.6 and pl.a == null:
		if threat != k: threat = k; off = rng.randfn(0.0, react * 0.22)      # his timing is never the same twice
		if tc > 0.42 and pl.alone > 0.2: return false
		i.hit = tc < 0.075 + off and not last.get("hit", false) and pl.alone > K.FRESH; if pl.ground: i.x = 0.0
		return true
	threat = ""
	if pl.counter_t > 0 and pl.a == null and pl.counter_t < K.COUNTER - react * 0.5: i.hit = not last.get("hit", false); return true
	for q in b.waves: if pl.ground and absf(q.x - p.x) < 3.2 and (p.x - q.x) * q.d > 0: hop = 0.3
	if k == "tell_stomp" and pl.ground and b.n(k) - see[2] - react < 0.10 and absf(d) < b.HW + 3.5: hop = 0.3      # near it there is no time to see the wave: he goes by the lifted wheels
	return false
## the red ring: out of it, or through it with a dash at the last moment
func _away(i: Dictionary, see: Array, d: float) -> void:
	var left: float = b.n("tell_shake") - see[2] - react; if threat != "shake": threat = "shake"; off = rng.randfn(0.0, react * 0.2)
	i.x = -signf(d) if absf(d) > 0.2 else 1.0; i.hit = false; i.thread = pl.a != null and left > 0.25 and signf(pl.v.x) != signf(d); i.dash = left < 0.07 + off and pl.dash_ok and pl.a == null and pl.p.distance_to(Vector2(b.x, b.y + b.H * 0.6)) < b.N.shake_r + 2.2
func _ground(i: Dictionary, see: Array) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var k: String = see[0]; var gap: float = absf(d) - b.HW; var easy: bool = k in ["crash", "stagger", "reel"]
	i.x = signf(d) if gap > 1.4 else 0.0
	if k == "tell_over" and pl.ground and pl.trap_cd <= 0 and w.trap.is_empty() and see[2] > 0.2 and gap > 1.8 and b.in_front(p): i.thread = pl.face == signf(d) and not last.get("thread", false); i.y = -1.0 if i.thread else 0.0; i.x = signf(d) if not i.thread else 0.0; return      # a thread over its way: it trips
	if k in ["tell_charge", "tell_over"] and gap < 7: i.x = -signf(d) if absf(p.x - w.ARENA.get_center().x) < 14 else 0.0
	if not w.fires.is_empty(): for f in w.fires: if p.x > f.x0 - 0.8 and p.x < f.x1 + 0.8 and pl.ground: hop = 0.3
	i.jump = hop > 0
	if gap < 2.3:
		var front: bool = b.in_front(p) and not easy
		if winding > 0 or front and k in ["think", "rest", "tell_stomp", "tell_bolt", "roar"]:      # the plates: only the heavy one
			winding = winding + T.DT if winding > 0 else T.DT; i.hit = winding < K.HOLD + K.FULL + 0.12
			if not i.hit: winding = 0
		elif not front and not k.begins_with("tell_gore") and not k.begins_with("tell_tail"): i.hit = not last.get("hit", false) and (pl.hit_t < 0 or pl.hit_done)
	for t in b.bolts: if not t.mine and t.p.distance_to(p) < 2.6: i.hit = not last.get("hit", false)
func _tricks(i: Dictionary, see: Array) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x
	var lay: bool = pl.ground and pl.trap_cd <= 0 and absf(d) > 7 and see[0] not in ["charge"]; var now_: bool = lay and pl.face == signf(d) and not last.get("thread", false)
	if now_: i.y = -1.0; i.thread = true
	elif lay: i.x = signf(d)
	else: _air(i, see)
	if pl.a and not pl.a.boss and p.distance_to(pl.a.p) > 2.2 and absf(pl.a.p.x - b.x) < 8.0 and absf(d) > 3.0: i.thread = true; i.dash = not last.get("dash", false)
	if pl.a and pl.a.boss: i.thread = true; i.hit = not last.get("hit", false) and pl.id != "grapple"
	if pl.fling > 0: i.x = signf(d); i.y = 0.0; i.thread = false; i.dash = false; i.hit = b.body().grow(K.STONE - 1.0).has_point(p) and see[0] != "tell_shake" and not last.get("hit", false)
	if pl.id == "sling": i.thread = false
## threads between things: a trap under the iron, tied to it; the horn tied to whatever is near; its charge stolen
func _weave(i: Dictionary, see: Array) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var t = w.ties; var k: String = see[0]
	if pl.a and pl.a.boss:
		if pl.stole: i.x = signf(d); i.y = 0.6; i.thread = false; return      # thrown over it
		if t.carry == null and t.lines.size() < 2 and k not in ["tell_shake"]: i.thread = true; i.y = -1.0; i.jump = not last.get("jump", false); return
		i.thread = true; i.hit = not last.get("hit", false) and pl.id != "grapple"; return
	if t.carry and pl.a == null:      # an end in his hand: up, and catch what hangs there
		i.y = 1.0; i.x = signf(d) * 0.3 if k not in ["charge", "tell_gore", "gore"] else 0.0; if pl.ground and cd <= 0: hop = 0.3; cd = 0.5
		i.jump = hop > 0; i.thread = not pl.ground and pl.aim != null and t.why_not(pl.aim) == ""; return
	if k == "charge" and pl.a == null and not b.stolen and absf(d) < 9.0 and pl.aim and pl.aim.boss and not pl.ground: i.thread = true; return
	if pl.ground and pl.trap_cd <= 0 and t.lines.size() < 2 and k not in ["charge", "tell_charge", "tell_gore", "gore"] and absf(d) > 6:
		var best = null; for q in t.things: if q.hang and (q.p.x - p.x) * signf(d) > -3.0 and absf(q.p.x - p.x) < absf(d) - 4.0 and (best == null or absf(q.p.x - p.x) < absf(best.p.x - p.x)): best = q
		if best and absf(best.p.x - p.x) > 2.5: i.x = signf(best.p.x - p.x); return
		if best:
			i.thread = pl.face == signf(d) and not last.get("thread", false); i.y = -1.0 if i.thread else 0.0; if not i.thread: i.x = signf(d)
			return
	_air(i, see)
func _air(i: Dictionary, see: Array) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var ar: Rect2 = w.ARENA
	var low: bool = p.y < b.y + 4.0; var danger: bool = see[0] in ["charge", "tell_turn", "gore", "tail"] or see[0] in ["tell_charge", "tell_gore", "tell_tail", "tell_over"] and see[2] > 0.25
	if see[0] in ["tell_gore", "gore", "tell_tail", "tail"] and absf(d) > 7: danger = false
	var shake: bool = see[0] == "tell_shake"
	if shake and absf(d) < 6: _away(i, see, d); return
	if pl.ground and pl.ground_s and pl.ground_s.kind == "thin" and pl.ground_s != b.top and absf(d) < 4.5 and not danger and pl.p.y > b.y + b.H + 1: i.y = -1.0; i.jump = not last.get("jump", false); return      # it stands under his platform: down onto its back
	if pl.a:
		i.thread = true; i.x = signf(d); var n: Vector2 = p - pl.a.p
		if danger and absf(d) < 9: i.y = 0.8
		elif absf(d) < 4.5 and p.y > b.y + 3.6 and absf(pl.v.x) > 2: i.thread = false
		elif absf(atan2(n.x, -n.y)) > 0.8 and signf(n.x) == signf(pl.v.x) and signf(pl.v.x) == signf(d) and absf(d) > 5: i.thread = false
	else:
		i.x = signf(d) if absf(d) > 1.0 else 0.0
		if danger and low: i.x = signf(ar.get_center().x - p.x)
		if pl.ground and (danger or absf(d) < 9) and cd <= 0: hop = 0.3; cd = 0.55
		for q in b.waves: if pl.ground and absf(q.x - p.x) < 3.0 and (p.x - q.x) * q.d > 0: hop = 0.3
		if not pl.ground and pl.aim and not pl.aim.boss and (danger or p.y < b.y + 5.0) and (absf(d) > 3.4 or danger) and pl.v.y < 5: i.thread = true
		if danger and low and absf(d) < 6 and not pl.ground and pl.dash_ok: i.y = 1.0; i.dash = true
	i.jump = hop > 0
	for t in b.targets(): if pl._near(t.r).distance_to(p) < 2.2 and (pl.hit_t < 0 or pl.hit_done and pl.last_t > 0.05): i.hit = not last.get("hit", false)
