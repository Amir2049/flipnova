extends "res://sim/pilot_sky.gd"
# A PLAYER MADE OF RULES for SEVER: he leaves the red line, dashes through some, answers the ring, strikes when the other is open. He says that the fight can be won, not that it is fun.
var side := 1.0; var style := "both"      # against his body: "meet" the strokes, "dash" through them, or both in turn
var was_ := 9.0; var pick := 0
func input(dt: float) -> Dictionary: return super.input(dt).duplicate()      # the rules may take a button out of it: his memory of what he pressed stays
func _think(dt: float) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}; hop = maxf(0.0, hop - dt); cd = maxf(0.0, cd - dt); if pl.dead: return i
	var s = w.sky; var h = s.him; var p: Vector2 = pl.p; if not s.act.is_empty() or s.over: return i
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
