extends RefCounted
# A PLAYER MADE OF RULES for the stolen sky: he presses the same buttons as a thumb, `react` seconds late, and lets one press in `sloppy` slip. He says that the way can be flown, not that it is fun.
const T := preload("res://sim/tune.gd")
var w; var pl; var react := 0.0; var sloppy := 0; var hist := []; var last := {}; var hop := 0.0; var rng := RandomNumberGenerator.new(); var hang := 0.0; var skip_ := 0.0; var out := false; var cd := 0.0
func input(dt: float) -> Dictionary:
	var i := _think(dt); hist.append(i); var n := int(react / dt); while hist.size() > n + 1: hist.pop_front()
	i = hist[0].duplicate(); skip_ = maxf(0.0, skip_ - dt)
	for k in ["jump", "thread", "dash", "hit"]:
		if i[k] and not last.get(k, false) and sloppy > 0 and rng.randi() % sloppy == 0: skip_ = 0.18
		if skip_ > 0.0: i[k] = false
		i[k + "_p"] = i[k] and not last.get(k, false)
	last = i; return i
func _think(dt: float) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}; hop = maxf(0.0, hop - dt); cd = maxf(0.0, cd - dt); if pl.dead: return i
	var s = w.sky; var p: Vector2 = pl.p; i.x = 1.0; i.jump = hop > 0.0
	for t in s.targets():      # what is near is hit
		var q: Vector2 = pl._near(t.r); if q.distance_to(p) < 2.6 and pl.hit_t < 0.0 and cd <= 0.0: i.hit = true; cd = 0.10; pl.stick = q - p
	if pl.a and not pl.a.foe: return _hang(i, dt)
	hang = 0.0
	if not pl.ground: i.thread = _wants(p)
	elif s.aboard(pl): _ride(i)
	else: _walk(i)
	if p.x > 1001.0 and p.y > 58.0: _last(i)
	return i
func _wants(p: Vector2) -> bool: return pl.aim != null and (pl.aim.foe or pl.aim.p.x > p.x - 2.0) and (pl.v.y < 6.0 or pl.aim.kind == "comet")
func _hang(i: Dictionary, dt: float) -> Dictionary:
	hang += dt; i.thread = true; var a = pl.a
	if a.kind == "comet":
		var c = w.sky.comets.filter(func(q): return q.an == a)[0]; i.y = 0.8; if c.u > 0.93: i.thread = false
		return i
	var way: float = 1.0; if p_last(): way = 1.0 if goal().x > pl.p.x else -1.0
	i.x = way; var off: Vector2 = pl.p - a.p
	if off.x * way > 0.4 and pl.v.x * way > 0.0 and (pl.ripe() > 0.52 or pl.v.y > 6.0 and off.x * way > 3.5) or hang > 3.2: i.thread = false
	return i
func _edge() -> float: return pl.ground_s.r.end.x - pl.p.x if pl.ground_s else 9.0
func _walk(i: Dictionary) -> void:
	var s = w.sky; if pl.aim and pl.aim.kind in ["star", "comet"] and pl.aim.p.x > pl.p.x + 1.0 and _edge() < 1.6: i.thread = true
	if _edge() < 1.0: hop = 0.3; i.jump = true
	for q in s.stars: if q.cage and absf(q.an.p.x - pl.p.x) < 1.6 and q.an.p.y - pl.p.y < 6.0 and hop <= 0.0: hop = 0.3; i.jump = true
	if s.whale.st in ["hid", "come"] and pl.p.x > 355.0 and pl.p.x < 366.0: i.x = 0.0; i.jump = false; i.thread = false; hop = 0.0
	elif pl.p.x > 340.0 and pl.p.x < 366.0: i.thread = false
func _ride(i: Dictionary) -> void:
	var h = w.sky.next_hook(pl.p.x) if w.sky.hooks.all(func(q): return q.st != "tell") else w.sky.hooks.filter(func(q): return q.st == "tell")[0]; var near := false; if h and h.x - pl.p.x < 9.0: near = true; if h.k == "low" and h.x - pl.p.x < 4.6 and h.x > pl.p.x: hop = 0.3; i.jump = true
	var s = w.sky; var u: float = pl.p.x - s.whale.x; i.x = 0.0 if u > 26.0 and u < 36.0 else 1.0 if u <= 26.0 else -1.0
	if near and i.x > 0.0: i.x = 0.0
	for b in s.bolts: if absf(b.x - pl.p.x) < 2.6: i.x = 1.0 if pl.p.x >= b.x and u < 41.0 or u < 5.0 else -1.0
	if s.whale.st in ["dive", "under"] or s.whale.st == "call" and not s.whale.dived and s.whale.t > 0.9: i.x = 1.0; i.jump = true; hop = 0.3; i.thread = pl.aim != null
func p_last() -> bool: return pl.p.x > 1001.0 and pl.p.y > 55.0
func goal() -> Vector2:
	var best = null; for k in w.sky.knots: if not k.cut and (best == null or absf(k.r.get_center().x - pl.p.x) < absf(best.r.get_center().x - pl.p.x)): best = k
	return best.r.get_center() if best else Vector2(1026, 61)
func _last(i: Dictionary) -> void:
	var g := goal(); var d: float = g.x - pl.p.x; i.x = signf(d) if absf(d) > 1.2 else 0.0; if w.sky.over: i.x = 0.0; i.hit = false; return
	for b in w.sky.bolts: if absf(b.x - pl.p.x) < 2.4 and pl.ground: i.x = 1.0 if pl.p.x >= b.x else -1.0
	if g.y > pl.p.y + 3.0:
		if pl.ground and absf(d) < 14.0: hop = 0.3; i.jump = true
		if not pl.ground: i.thread = pl.aim != null
	elif pl.ground: i.thread = false; if pl.p.x < 1004.5: i.x = 1.0
