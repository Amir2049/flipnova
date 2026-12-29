extends "res://sim/pilot_sky.gd"
# A PLAYER MADE OF RULES for the king's fleet: HIT when somebody is marked, in the rhythm; away from red; over the waves; THREAD at the great ball.
var beat := 0.0; var duck := 0.0; var down := false
func _think(dt: float) -> Dictionary:
	var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}; hop = maxf(0.0, hop - dt); cd = maxf(0.0, cd - dt); duck = maxf(0.0, duck - dt); if pl.dead: return i
	var s = w.sky; var p: Vector2 = pl.p; if s.over: return i
	down = false; i.x = _way(s, p); i.jump = hop > 0.0; if down: i.y = -1.0
	var m: Dictionary = s.mark(pl, Vector2(i.x, 0.0)); if m.is_empty() and i.x != 0.0 and not s.storm.on: m = s.mark(pl, Vector2.ZERO)
	var b = s.great.ball
	if b != null and not b.back and b.spin < 0.0:
		i.x = 0.0; if b.p.distance_to(p) < 11.0: i.thread = true
		return i
	if not m.is_empty() and not m.red and s.f == null and s.thru < 0.0 and cd <= 0.0 and (s.chain == 0 or s.since > 0.20): i.hit = true; cd = 0.14; i.x = signf(m.p.x - p.x) if absf(m.p.x - p.x) > 1.0 else 0.0; i.y = clampf((m.p.y - p.y) / 8.0, -1, 1) if absf(m.p.y - p.y) > absf(m.p.x - p.x) else 0.0
	if not m.is_empty() and m.red and m.p.distance_to(p) < 3.4: i.x = -signf(m.p.x - p.x)
	if pl.ground:
		for q in s.waves: if (q.x - p.x) * q.d < 0.0 and absf(q.x - p.x) < 2.8: hop = 0.28; i.jump = true
		for q in s.shells: if not q.back and absf(q.p.x - p.x) < 3.4 and absf(q.p.y - p.y) < 1.4 and not i.hit: hop = 0.28; i.jump = true
		for q in s.foes: if q.st == "tell" and absf(q.p.x - p.x) < 2.6 and q.t > 0.3 and not i.hit: hop = 0.25; i.jump = true
		if pl.ground_s and i.x > 0.0 and pl.ground_s.r.end.x - p.x < 1.0: hop = 0.32; i.jump = true
	else: i.thread = _wants(p) and p.y < s.sea(p.x) + 22.0 and pl.v.y < -4.0 and m.is_empty()
	for q in s.rains: if absf(q.p.x - p.x) < 2.6 and q.t > 0.5 and pl.ground: hop = 0.3; i.jump = true; i.dash = true
	if pl.a and pl.a.kind == "ring": i.thread = true; hang += dt; var off: Vector2 = p - pl.a.p; if off.x > 0.4 and pl.v.x > 0.0 and pl.v.y > 5.0 or hang > 2.5: i.thread = false; hang = 0.0
	return i
func _way(s, p: Vector2) -> float:
	var o = s.here(p.x); var left = s._left(p.x + 6.0); if left: o = left
	if o == null or o.i == 2 or not o.seen: return 1.0
	var to = null
	if o.open: to = o.core
	else:
		for g in o.guns: if g.on and (to == null or absf(g.p.x - p.x) < absf(to.x - p.x)): to = g.p
		if to == null: for q in s.foes: if q.ship == o and not q.dead_() and (to == null or absf(q.p.x - p.x) < absf(to.x - p.x)): to = q.p
	if to == null: to = Vector2(o.x0 + (o.x1 - o.x0) * 0.55, o.y)
	if absf(to.x - p.x) < 2.0 and to.y > p.y + 6.0 and pl.ground: hop = 0.3
	if to.y < p.y - 4.0 and absf(to.x - p.x) < 8.0 and pl.ground: down = true; hop = 0.05
	return signf(to.x - p.x) if absf(to.x - p.x) > 1.4 else 0.0
