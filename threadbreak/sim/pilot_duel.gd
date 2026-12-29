extends "res://sim/pilot_sky.gd"
# A PLAYER MADE OF RULES for SEVER: he leaves the red line, dashes through some, answers the ring, strikes when the other is open. He says that the fight can be won, not that it is fun.
var side := 1.0
func input(dt: float) -> Dictionary: return super.input(dt).duplicate()      # the rules may take a button out of it: his memory of what he pressed stays
func _think(dt: float) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}; hop = maxf(0.0, hop - dt); cd = maxf(0.0, cd - dt); if pl.dead: return i
	var s = w.sky; var h = s.him; var p: Vector2 = pl.p; if not s.act.is_empty() or s.over: return i
	if s.sew:
		if s.whole_: i.hit = fmod(w.time, 0.5) < 0.1; return i
		i.thread = s.pull == "" or s.pull == "tell" and s.pull_t < s.M.pull[s.hard()] - react - 0.16; return i
	if s.clash_t >= 0.0 or h.st == "rush": i.hit = absf(s.ring() - react) < 0.03; return i
	if s.knot_t >= 0.0: i.thread = true; return i
	if s.knot >= 100.0 and s.ball_t < 0.0 and h.st in ["drift", "tell", "open"]: i.thread = true; return i
	if s.at == 2 and not s.mine: i.thread = true
	i.jump = hop > 0.0; var worst = null
	for c in s.lines: if c.st == "live" or c.for_ - c.t < 0.62 + react: if c.off(p + pl.v * 0.12) < 1.7 and (worst == null or c.for_ - c.t < worst.for_ - worst.t): worst = c
	if s.at == 2 and not s.mine and worst == null: i.x = 1.0 if fmod(w.time, 3.0) < 1.5 else -1.0; return i
	if worst and not s.safe_here(p):
		var c = worst; var left: float = c.for_ - c.t; if absf(c.d.x) > 0.9:
			if pl.ground and left - react < 0.34 and hop <= 0.0: hop = 0.4; i.jump = true
		else:
			var at_x: float = c.p.x + c.d.x / c.d.y * (p.y - c.p.y); var go := signf(p.x - at_x) if absf(p.x - at_x) > 0.15 else side; var fl: float = w.floor_under(p.x + go * 2.6, p.y + 0.4); if pl.ground and fl < p.y - 7.0: go = -go
			i.x = go; if left - react < 0.03 and left - react > -0.05 and (int(c.i) % 3 == 0 or c.off(p) < 0.7) and pl.dash_cd <= 0.0: i.dash = true; i.x = -go if absf(p.x - at_x) > 0.4 else go
		return i
	if h.open_() and cd <= 0.0 and pl.stun <= 0.0 and not s.f and (s.chain == 0 or s.since - 0.0 > 0.16 - react): i.hit = true; cd = 0.24; return i
	var o: Dictionary = s.place(); var goal: float = h.p.x - signf(h.p.x - p.x) * 7.0; if s.at == 2 and s.mine: goal = minf(goal, s.bx - 1.0)
	if absf(goal - p.x) > 2.0: i.x = signf(goal - p.x); side = i.x
	if not pl.ground: 
		i.thread = _wants(p) and s.knot < 100.0
		if pl.a: return _hang(i, dt)
	elif i.x != 0.0 and w.floor_under(p.x + i.x * 1.4, p.y + 0.4) < p.y - 1.6 and p.x > o.x0 and p.x < o.x1: hop = 0.35; i.jump = true
	return i
func p_last() -> bool: return false
