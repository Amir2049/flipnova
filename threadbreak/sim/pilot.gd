extends RefCounted
# A PLAYER MADE OF RULES, for tests, pictures and the title: he presses the same buttons as a thumb. `react` = how late he sees things (s). He is not a person: he says that the way can be walked, not that it is fun.
const T := preload("res://sim/tune.gd")
var w; var pl; var b
var react := 0.2
var hist := []
var hold := false
var last := {}
var hop := 0.0
var rng := RandomNumberGenerator.new()
var zipd := 0.0
var cd := 0.0; var slackt := 0.0
func input(dt: float) -> Dictionary:
	hop = maxf(0, hop - dt); cd = maxf(0, cd - dt); zipd = maxf(0, zipd - dt)
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}
	if pl.dead: return _edge(i)
	if b and b.on: _fight(i)
	elif b and b.hp <= 0: pass
	else: _run(i)
	return _edge(i)
func _edge(i: Dictionary) -> Dictionary:
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i[k] and not last.get(k, false)
	last = i; return i
func _run(i: Dictionary) -> void:
	var p: Vector2 = pl.p; i.x = 1.0
	if pl.ground:
		var front: float = w.floor_under(p.x + pl.v.x * 0.07 + 0.5, p.y - T.HY + 0.6)
		if front < p.y - T.HY - 1.0: hop = 0.28
		if w.solid_at(Vector2(p.x + 0.9, p.y - 0.3)) and cd <= 0: hop = 0.3; cd = 0.45
	i.jump = hop > 0
	if p.x > 98 and p.x < 104.5 and p.y < 13.7:      # the slingshot
		if p.x > 100.8 and p.y < 7 and pl.ground: i.x = -1.0; return
		if pl.a: i.thread = true; i.dash = not last.get("dash", false); return
		if not pl.ground and pl.v.y < 9 and pl.aim: i.thread = true
		return
	if p.x > 95 and p.x < 98.7 and p.y > 4.2 and pl.ground and cd <= 0: hop = 0.3; cd = 0.45
	if pl.a:
		i.thread = true; var n: Vector2 = p - pl.a.p; if pl.v.length() < 1.5 and pl.a.p.x > 60: slackt += T.DT; if slackt > 0.4: slackt = 0; i.dash = true      # hangs against a wall: slingshot up
		if n.x > 0 and atan2(n.x, -n.y) > 0.72 and pl.v.x > 2: i.thread = false
	elif not pl.ground and pl.aim and pl.aim.p.x > p.x - 1.0 and pl.v.y < 6 and (w.floor_under(p.x + 3.0, p.y) < p.y - 7 or p.y < pl.stood - 0.5): i.thread = true
func _fight(i: Dictionary) -> void:
	hist.append([b.st, b.x, b.t]); var lag := int(react / T.DT); if hist.size() > lag + 1: hist.pop_front()
	var see: Array = hist[0]; var p: Vector2 = pl.p; var d: float = b.x - p.x; var ar: Rect2 = w.ARENA
	var low: bool = p.y < b.y + 4.0; var danger: bool = see[0] in ["charge", "tell_turn"] or see[0] == "tell_charge" and see[2] > 0.25
	var shake: bool = see[0] == "tell_shake"
	if shake and absf(d) < 6: i.x = -signf(d) if absf(d) > 0.2 else 1.0; i.dash = pl.dash_ok and pl.a == null; i.thread = pl.a != null; return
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
		if not pl.ground and pl.aim and (danger or p.y < b.y + 5.0) and (absf(d) > 3.4 or danger) and pl.v.y < 5: i.thread = true
		if danger and low and absf(d) < 6 and not pl.ground and pl.dash_ok: i.y = 1.0; i.dash = true
	i.jump = hop > 0
	for t in b.targets(): if pl._near(t.r).distance_to(p) < 2.2 and pl.hit_t < 0: i.hit = not last.get("hit", false)
