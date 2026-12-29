extends "res://sim/pilot_sky.gd"
# A PLAYER MADE OF RULES for SEVER: he leaves the red line, dashes through some, answers the ring, strikes when the other is open. He says that the fight can be won, not that it is fun.
var side := 1.0; var style := "both"      # against his body: "meet" the strokes, "dash" through them, or both in turn
var was_ := 9.0; var pick := 0
func input(dt: float) -> Dictionary: return super.input(dt).duplicate()      # the rules may take a button out of it: his memory of what he pressed stays
func _think(dt: float) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}; hop = maxf(0.0, hop - dt); cd = maxf(0.0, cd - dt); if pl.dead: return i
	var s = w.sky; var h = s.him; var p: Vector2 = pl.p; if not s.act.is_empty() or s.over: return i
	if s.way.on and not s.way.shade: return _road(i, s, p, dt)
	if s.way.still: i.x = 1.0; return i
	if s.sew:
		if s.whole_: i.hit = fmod(w.time, 0.5) < 0.1; return i
		i.thread = s.pull == "" or s.pull == "tell" and s.pull_t < s.M.pull[s.hard()] - react - 0.16; return i
	if s.deep.st == "leap" and s.deep.on: i.hit = absf(s.ring() - react - 0.06) < 0.03; return i
	if s.rain_t >= 0.0 or s.clash_t >= 0.0 or h.st == "rush": i.hit = absf(s.ring() - react) < 0.03; return i
	if s.knot_t >= 0.0: i.thread = true; return i
	if s.knot >= 100.0 and s.ball_t < 0.0 and h.st in ["drift", "tell", "open"]: i.thread = true; return i
	if s.deep.on: return _deep(i, s, h, p)
	if s.lines.is_empty() and (h.st != "tell" or s.gift > 0.0): return _blades(i, s, h, p)
	i.jump = hop > 0.0; var worst = null
	for c in s.lines: if c.st == "live" or c.for_ - c.t < 0.62 + react: if c.off(p + pl.v * 0.12) < 1.08 + c.wide and (worst == null or c.for_ - c.t < worst.for_ - worst.t): worst = c
	if worst:
		var c = worst; var left: float = c.for_ - c.t; if absf(c.d.x) > 0.9:
			if pl.ground and left - react < 0.34 and hop <= 0.0: hop = 0.4; i.jump = true
		else:
			var at_x: float = c.p.x + c.d.x / c.d.y * (p.y - c.p.y); var go := signf(p.x - at_x) if absf(p.x - at_x) > 0.15 else side; var fl: float = w.floor_under(p.x + go * 2.6, p.y + 0.4); if pl.ground and fl < p.y - 7.0: go = -go
			i.x = go if int(c.i) % 3 != 0 or pl.dash_cd > 0.0 else 0.0; if left - react < 0.03 and left - react > -0.05 and (int(c.i) % 3 == 0 or c.off(p) < 0.7) and pl.dash_cd <= 0.0: i.dash = true; i.x = -go if absf(p.x - at_x) > 0.4 else go
		return i
	if h.open_() and cd <= 0.0 and pl.stun <= 0.0 and not s.f and (s.chain == 0 or s.since - 0.0 > 0.16 - react): i.hit = true; cd = 0.24; return i
	var o: Dictionary = s.place(); var goal: float = h.p.x - signf(h.p.x - p.x) * 7.0
	if absf(goal - p.x) > 2.0: i.x = signf(goal - p.x); side = i.x
	if not pl.ground: 
		i.thread = _wants(p) and s.knot < 100.0
		if pl.a: return _hang(i, dt)
	elif i.x != 0.0 and w.floor_under(p.x + i.x * 1.4, p.y + 0.4) < p.y - 1.6 and p.x > o.x0 and p.x < o.x1: hop = 0.35; i.jump = true
	return i
## blade to blade (sim/blade.gd): he meets a stroke or dashes through it, leaves what is red, jumps what runs along the floor, and strikes only when the guard is down
func _blades(i: Dictionary, s, h, p: Vector2) -> Dictionary:
	var A = s.arm; i.jump = hop > 0.0; var n: float = A.next(pl); var was := was_; was_ = n; var x: float = h.p.x - p.x; var d := absf(x); var to := signf(x) if d > 0.1 else side; var o: Dictionary = s.place(); if pl.a: i.thread = false
	if h.st == "broken": i.hit = h.t > 0.35 + react and fmod(w.time, 0.4) < 0.05; return i
	if s.gift > 0.0: i.hit = s.gift < s.M.gift - 0.12 - react and fmod(w.time, 0.3) < 0.05; return i
	var wave: float = A.wave_in(pl); if wave < 0.24 + react and wave > 0.05:
		if pl.ground and hop <= 0.0: hop = 0.42; i.jump = true
		return i
	var red: bool = h.st == "swing" and A.o.has("red"); if red and h.t > 0.15 + react:
		var far: float = 6.4 if h.k == "great" else 3.4; if d < far:
			var room: float = (p.x - o.x0) if x > 0.0 else (o.x1 - p.x); i.x = -to if room > 4.0 else to; if n - react < 0.04 and pl.dash_cd <= 0.0: i.dash = true
		return i
	if n < 0.34 + react:
		var lead := 0.085 + react; if n < lead and was >= lead: pick += 1; if style == "dash" or style == "both" and pick % 3 == 2: i.dash = true; i.x = to
		elif n < lead and was >= lead or n < lead and h.st == "swing" and A.i > 0 and was > 0.3: i.hit = true
		return i
	var clear: bool = n > 0.42 + react and not s.quiet
	if h.st == "open" and clear and h.left > 0.12:
		if d > 2.6: i.x = to
		if d < 4.6 and absf(h.p.y - p.y) < 2.6 and cd <= 0.0 and pl.stun <= 0.0: i.hit = true; cd = 0.17
		if d > 6.0 and pl.dash_cd <= 0.0 and h.left > 0.6: i.dash = true
		return i
	if h.st == "swing": if d > 6.0 or h.k == "throw": return i
	if d > 5.0: i.x = to
	elif d < 2.6: i.x = -to if (p.x - o.x0 if x > 0.0 else o.x1 - p.x) > 5.0 else 0.0
	side = to; return i
func p_last() -> bool: return false

## in the depth: he looks at what comes, takes the nearest place where nothing will be, and rolls through what he cannot leave
func _deep(i: Dictionary, s, h, p: Vector2) -> Dictionary:
	var D = s.deep; var near := []; i.jump = hop > 0.0
	for c in s.lines: if c.st == "live" or c.for_ - c.t < 0.85 + react: near.append(c)
	var first := 9.0; for c in near: if c.st == "tell": first = minf(first, c.for_ - c.t)
	if D.k == "run":
		near = near.filter(func(c): return c.st == "live" or c.for_ - c.t < first + 0.2)
		for c in near: if absf(c.d.x) > 0.9 and pl.ground and hop <= 0.0 and c.for_ - c.t - react < 0.24: hop = 0.3; i.jump = true
		near = near.filter(func(c): return absf(c.d.x) <= 0.9)
	elif h.open_() and cd <= 0.0 and pl.stun <= 0.0 and not s.f and (s.chain == 0 or s.since > 0.16 - react) and h.st != "thrown": i.hit = true; cd = 0.24; return i
	var goal := p; var hoop = D.next_hoop() if D.k == "fly" else null; if hoop: goal = hoop.p
	elif D.k == "run": goal = Vector2(D.O.x, p.y)
	if _near(near, goal) < 0.4 or _near(near, p) < 0.0:
		var best := 1e9; var B: Rect2 = D.box(); var from := p
		for a in 11: for b in (6 if D.k == "fly" else 1):
			var q := Vector2(B.position.x + B.size.x * a / 10.0, B.position.y + B.size.y * b / 5.0) if D.k == "fly" else Vector2(D.O.x - 5.0 + a, p.y); var m := q.distance_to(from) * 0.12 - minf(_near(near, q), 0.9) * 4.0; if m < best: best = m; goal = q
	var d := goal - p; if d.length() > 0.4: i.x = clampf(d.x * 0.6, -1, 1); i.y = clampf(d.y * 0.6, -1, 1)
	for c in near: if c.st == "tell" and c.off(p) < c.wide + 0.2 and c.for_ - c.t - react < 0.06 and pl.dash_cd <= 0.0 and (D.k == "fly" or absf(c.d.x) <= 0.9): i.dash = true
	return i
static func _near(l: Array, q: Vector2) -> float:
	var m := 9.0; for c in l: m = minf(m, c.off(q) - c.wide - 0.35)
	return m

## the way to him (sim/way.gd): to the next place of the road, over the gaps, on the thread; he looks at the shears before he goes, and stands as bait where a red rope is
var seen_t := 0.0; var told := 0.0
func _road(i: Dictionary, s, p: Vector2, dt: float) -> Dictionary:
	var Y = s.way; var J = Y.jaws; i.jump = hop > 0.0
	if Y.stop == 22 and Y.stood == Y.road.last:
		i.x = 1.0; if pl.ground and _under().end.x - p.x < 0.8 and hop <= 0.0: hop = 0.36; i.jump = true
		return i
	var g: Dictionary = Y.goal(); var b: Rect2 = g.b.r; var feet := p.y - T.HY; var P = w.puppets; if pl.lift_t > 0.0: return i
	# a pair that has stopped over him
	for q in J.list:
		if not q.on or q.st != "tell" or q.k != "hunt" and pl.ground == false: continue
		if q.t > react + 0.12 and q.inside(p, 0.9) and pl.ground:
			var room_l: float = p.x - _under().position.x; var room_r: float = _under().end.x - p.x; var half: float = q.wide(p.distance_to(q.p)) + 0.9; var to := -1.0 if p.x < q.p.x else 1.0
			if (room_l if to < 0.0 else room_r) < half: to = -to
			i.x = to; i.dash = J.tell(q) - q.t < 0.30 and pl.dash_cd <= 0.0; return i
	if Y.ride >= 0.0 and Y.ride < Y.RIDE.t + Y.RIDE.wait: return _down(i, Y, p)
	var c: Array = P.coming(pl); if c[0] < 0.10 + react and cd <= 0.0: i.hit = true; i.x = 0.0; cd = 0.24; return i
	var near = null; for q in P.alive(): if q.kind != "hang" and absf(q.p.x - p.x) < 13.0 and absf(q.y - feet) < 1.6 and (near == null or absf(q.p.x - p.x) < absf(near.p.x - p.x)): near = q
	if near and pl.ground: return _meets(i, near, p, J)
	if near and absf(near.p.x - p.x) < 2.6 and cd <= 0.0 and not pl.a: i.hit = true; cd = 0.2
	# a red rope that is to be cut: he goes and stands there
	var bait := INF; if Y.stop == 6 and not Y.road.bridge.on: bait = -145.2
	elif Y.stop in [8, 9] and not Y.free and Y.beaten: bait = -98.9
	elif Y.stop == 21 and Y.ride < 0.0: bait = -95.6
	if bait < INF and pl.ground: i.x = clampf((bait - p.x) * 1.4, -1, 1) if absf(bait - p.x) > 0.3 else 0.0; return _careful(i, J, p)
	if Y.stop == 9 and Y.free and b.position.y > 10.0 and feet < 19.9 and pl.ground: i.x = clampf(-95.5 - p.x, -1, 1) if absf(-95.5 - p.x) > 0.4 else 0.0; return i
	if pl.a and not pl.a.foe: return _swings(i, g, p, dt)
	hang = 0.0; var tx := clampf(p.x, b.position.x + 0.9, b.end.x - 0.9); var to := signf(tx - p.x) if absf(tx - p.x) > 0.2 else 0.0; var rings: Array = g.rings.filter(func(q): return q.on)
	if not pl.ground:
		i.x = to if to != 0.0 else clampf((tx - p.x) * 2.0, -1, 1); if not rings.is_empty(): var way := signf(b.get_center().x - p.x); i.thread = pl.aim in rings and pl.v.y < 7.0 and (pl.aim.p.x - p.x) * way > -1.0; i.x = way if rings.size() > 1 or absf(rings[0].p.x - p.x) > 2.0 else i.x
		return i
	var up := b.end.y - feet; var out: float = maxf(b.position.x - p.x, p.x - b.end.x)      # how far beside it
	if not rings.is_empty():
		var way := signf(rings[0].p.x - p.x); var edge: float = (_under().end.x - p.x) if way > 0.0 else (p.x - _under().position.x); i.x = way
		for q in J.list: if q.on and q.k == "beat" and q.tag in ["air", "high"] and (q.p.x - p.x) * way > 0.0 and (b.get_center().x - q.p.x) * way > 0.0 and edge < 2.2 and J.next(q) < 2.35 and not (Y.falling and p.y - Y.front < 5.0): i.x = 0.0; return i
		if edge < 0.8 or absf(rings[0].p.x - p.x) < 5.0: hop = 0.3; i.jump = true
		return _careful(i, J, p)
	i.x = to
	if up > 0.5:
		var side_: float = minf(p.x - _under().position.x, _under().end.x - p.x); if (out < (1.6 if up > 1.9 else 3.4) or out < 3.6 and side_ < 0.5) and hop <= 0.0 and pl.v.y <= 0.1 and (out > -0.2 or g.b.kind == "thin"): hop = 0.36; i.jump = true
	elif out > 0.0:
		var edge: float = (_under().end.x - p.x) if to > 0.0 else (p.x - _under().position.x)
		if edge < 0.8 and out > 0.9 and hop <= 0.0: hop = 0.34; i.jump = true
	for z in Y.blocks: if z.r.position.x > p.x and z.r.position.x < p.x + 1.9 and absf(z.r.position.y - feet) < 0.4 and hop <= 0.0: hop = 0.3; i.jump = true
	return _careful(i, J, p)
## he does not walk between blades that close before he is through
func _careful(i: Dictionary, J, p: Vector2) -> Dictionary:
	if i.x == 0.0 or not pl.ground: return i
	for q in J.list:
		if not q.on or q.k == "hunt" or q.k == "once" or q.d.y > -0.5 or p.y > q.p.y or p.y < q.p.y - q.len - 1.0: continue
		var half: float = q.wide(q.p.y - p.y) + 0.45; var far: float = (q.p.x - p.x) * signf(i.x); if far > half and far < half + 1.1 + 6.0 * react and J.next(q) < (half + far) / 9.0 + 0.25 + 2.0 * react: i.x = 0.0; i.jump = false; hop = 0.0
	return i
func _meets(i: Dictionary, near, p: Vector2, J) -> Dictionary:
	var x: float = near.p.x - p.x; var to := signf(x); if near.st in ["tell", "cut", "bash"] and near.kind != "drop": i.x = 0.0 if near.kind == "sword" else -to; return _careful(i, J, p)
	if near.kind == "shield" and to * near.face < 0.0 and absf(x) < 4.5 and near.st != "open":
		hop = 0.35; i.jump = true; i.x = to; i.hit = absf(x) < 2.2 and cd <= 0.0
		if i.hit: cd = 0.2
	elif absf(x) < 2.5: i.x = 0.0; i.hit = cd <= 0.0 and pl.stun <= 0.0; cd = 0.18 if i.hit else cd; pl.stick = Vector2(to, 0)
	else: i.x = to
	if absf(x) < 2.5 and signf(pl.face) != to: i.x = to * 0.5
	return _careful(i, J, p)
func _swings(i: Dictionary, g: Dictionary, p: Vector2, dt: float) -> Dictionary:
	hang += dt; i.thread = true; var a = pl.a; var b: Rect2 = g.b.r; var last_: bool = g.rings.is_empty() or a == g.rings[-1]; var way := signf(b.get_center().x - a.p.x); i.x = way; if a.v.y > 1.0: hang = 0.0; return i
	var off: Vector2 = p - a.p; var feet := p.y - T.HY; var out := off.x * way
	if last_ and hang > 1.1 and feet < b.end.y - 1.0 and out < 0.0 and pl.zip_t <= 0.0: i.dash = true
	if out > 0.4 and pl.v.x * way > 0.0 and (pl.ripe() > 0.52 or pl.v.y > 6.0 and out > 3.5) or hang > 3.2: i.thread = false
	return i
## on the top of the tower that comes down: he keeps to the middle and leaves what trembles over him
func _down(i: Dictionary, Y, p: Vector2) -> Dictionary:
	var x: float = Y.road.top.r.position.x + 9.0; if absf(x - p.x) > 1.0: i.x = signf(x - p.x)
	return i
func _under() -> Rect2: return pl.ground_s.r if pl.ground_s else w.sky.way.order[w.sky.way.stop].r
