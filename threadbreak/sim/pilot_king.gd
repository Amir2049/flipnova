extends "res://sim/pilot.gd"
# The same player made of rules, against THE PUPPET KING. The way in is the old one; only the fight is new. Styles: air, ground, thread, weave, mix
var seen := {}; var safe_x := 0.0; var beat := 0.0; var go_up := 0.0; var picked := -1
func _fight(i: Dictionary) -> void:
	var l = b.cur; hist.append({"st": b.st, "t": b.t, "x": l.p.x, "y": l.p.y, "tx": l.tx, "i": l.i, "vx": l.v.x}); var lag := int(react / T.DT); if hist.size() > lag + 1: hist.pop_front()
	var see: Dictionary = hist[0]; beat = maxf(0, beat - T.DT); go_up = maxf(0, go_up - T.DT)
	var how := style; if style == "mix": how = ["air", "ground", "thread"][int(b.fight_t / 7.0) % 3]
	i.x = 0.0; if not _safe(i, see, how):
		if pl.free_t > 0 and pl.a == null and b.open() and _wind_up(i): pass
		elif b.open() and see.st in ["stuck", "clapped", "stagger", "lift"]: _cut_it(i, see, how)
		else: _wait_for(i, see, how)
	i.jump = i.jump or hop > 0
func phase_two() -> bool: return b.phase == 1
func _tap(i: Dictionary) -> void: i.hit = not last.get("hit", false)
func _wind_up(i: Dictionary) -> bool:
	if absf(b.cur.p.x - pl.p.x) > 11 or pl.free_t > 5.0 and winding <= 0: return false
	winding += T.DT; i.hit = winding < K.HOLD + K.FULL + 0.12; winding = winding if i.hit else 0.0; return true
## out of the way of what comes. true = that is all he does now
func _safe(i: Dictionary, see: Dictionary, how: String) -> bool:
	var p: Vector2 = pl.p; var l = b.limbs[see.i]; var ar: Rect2 = w.ARENA; var up: float = p.y - T.HY - b.fy
	for q in b.bolts:
		if q.mine or q.p.distance_to(p) > 3.4 or pl.alone < K.FRESH or pl.a: continue
		i.hit = q.p.distance_to(p) < 2.3 + absf(rng.randfn(0, 0.2)); return true
	for q in b.waves: if pl.ground and absf(q.x - p.x) < 3.4 and (p.x - q.x) * q.d > 0: hop = 0.3
	match see.st:
		"tell_slam", "slam", "tell_chomp", "chomp":
			var goal: float = see.tx if see.st.begins_with("tell") else see.x; var r: float = l.half.x + 1.1; var d := p.x - goal
			if see.t < 0.35 and see.st.begins_with("tell") and how != "ground" and not (phase_two() and b.again == 0): return false
			if absf(d) > r + 0.3: i.x = 0.0 if pl.a == null else signf(d); i.thread = pl.a != null; return true
			var s := signf(d) if absf(d) > 0.3 else signf(ar.get_center().x - p.x + 0.01); if goal + s * r > ar.end.x - 0.4 or goal + s * r < ar.position.x + 0.4: s = -s
			i.x = s; if see.st.begins_with("tell") and see.t > b.winds() * 0.6 and pl.dash_ok and pl.a == null: i.dash = not last.get("dash", false); i.y = 0.0
			if pl.a: i.thread = signf(pl.v.x) != s or absf(pl.v.x) < 7.0      # swings out of it, or lets go when he is already on the way
			return true
		"tell_sweep", "sweep":
			if up > 4.0: return false
			var gap: float = absf(l.p.x - p.x) - l.half.x; var coming: bool = (p.x - l.p.x) * b.side > 0; if see.st == "tell_sweep": if gap < 6 and coming: i.x = b.side
			if see.st == "tell_sweep" or not coming: return pl.ground
			var tc: float = gap / maxf(12.0, absf(l.v.x)); if threat != "sweep%d" % int(b.fight_t / 2): threat = "sweep%d" % int(b.fight_t / 2); off = rng.randfn(0.0, react * 0.2)
			if how in ["ground", "mix"]: i.hit = tc < 0.085 + off and not last.get("hit", false) and pl.alone > K.FRESH and pl.ground
			elif pl.ground and tc < 0.20 + off: hop = 0.34
			return true
		"tell_clap", "clap":
			if up < 2.6 or absf(p.x - l.tx) > 4.5: return pl.ground and see.st == "clap"
			if see.t < b.n("tell_clap") * 0.6: return false
			i.y = -1.0; if pl.ground and pl.ground_s and pl.ground_s.kind == "thin": i.jump = not last.get("jump", false)
			return true
		"tell_needle", "needle":
			for q in b.needles: if absf(q.x - p.x) < 1.2: i.x = signf(p.x - q.x) if absf(p.x - q.x) > 0.05 else 1.0; return true
		"tell_swing", "swing":
			if pl.a: i.thread = true; i.y = 1.0; if up > 9.0 and see.st == "swing" and absf(l.p.x - p.x) < 4.0: return false
			if up > 7.0 and pl.a: return true
			var gap: float = absf(l.p.x - p.x) - l.half.x; var coming: bool = (l.p.x - p.x) * l.v.x < 0; var tc := gap / maxf(6.0, absf(l.v.x))
			if how == "ground" or up < 3.0 and see.st == "swing" and tc < 0.35:
				if threat != "swing%d" % b.left: threat = "swing%d" % b.left; off = rng.randfn(0.0, react * 0.2)
				i.hit = see.st == "swing" and coming and tc < 0.085 + off and not last.get("hit", false) and pl.alone > K.FRESH; i.x = 0.0; return true
			if pl.ground and cd <= 0: hop = 0.3; cd = 0.5
			if not pl.ground and pl.a == null and pl.aim and not pl.aim.boss: i.thread = true; i.y = 1.0
			i.x = signf(w.ARENA.get_center().x - p.x) * 0.5; return true
	return false
## it lies there, or hangs still: up on it, and at the rope
func _cut_it(i: Dictionary, see: Dictionary, how: String) -> void:
	var p: Vector2 = pl.p; var l = b.cur; for q in b.alive(): if q.out and absf(q.p.x - p.x) < absf(l.p.x - p.x) - 1.0: l = q
	var d: float = l.p.x - p.x; var on_top: bool = pl.ground and pl.ground_s == l.top; var near: float = pl._near(l.rope()).distance_to(p)
	if near < 2.2 and pl.a == null:      # at the rope: different blows, one after the other
		if absf(d) > 1.4: i.x = signf(d)
		var k := int(b.fight_t * 2.2) % 3
		if on_top and how == "ground" and (winding > 0 or k == 2 and b.hold - b.t > 0.8): winding += T.DT; i.hit = winding < K.HOLD + K.FULL + 0.05; winding = winding if i.hit else 0.0
		elif on_top and how != "ground" and k == 1 and cd <= 0: hop = 0.25; cd = 0.6
		elif on_top and k == 2: i.y = 1.0; _tap(i)
		elif pl.hit_t < 0 or pl.hit_done: _tap(i)
		return
	winding = 0.0
	if pl.a and pl.a.boss: i.thread = true; i.hit = not last.get("hit", false) and pl.id != "grapple"; return
	if pl.a and how == "thread" and p.distance_to(pl.a.p) > 3.0 and absf(d) < 9.0 and absf(d) > 1.0 and signf(pl.a.p.x - p.x) != -signf(d): i.thread = true; i.dash = not last.get("dash", false); return      # thrown at it
	if pl.fling > 0 and how == "thread": i.x = signf(d); i.hit = near < K.STONE - 1.5 and not last.get("hit", false); return
	if pl.a:
		i.thread = true; i.x = signf(d); var n: Vector2 = p - pl.a.p; if absf(d) < 4.0 and pl.v.y > -2 or signf(n.x) == signf(d) and absf(atan2(n.x, -n.y)) > 0.7: i.thread = false
		return
	i.x = signf(d) if absf(d) > 0.8 else 0.0
	if how in ["thread", "air", "weave"] or l.high() > p.y + 2.2: if pl.aim and pl.aim == l.ring and not pl.ground: i.thread = true; return
	if pl.ground and (absf(d) < l.half.x + 1.2 or how != "ground" and absf(d) < 9.0) and cd <= 0 and not on_top: hop = 0.3; cd = 0.5
	if not pl.ground and l.high() > p.y + 1.0 and pl.aim and pl.v.y < 5 and absf(d) > 1.0: i.thread = true; i.y = 0.6
## nothing lies open: stay near, high for who likes it there, and at the ropes when they come by
func _wait_for(i: Dictionary, see: Dictionary, how: String) -> void:
	if (see.st in ["think", "lift", "phase", "spit", "needle"] or w.puppets.busy()) and _meet(i, 14.0): i.jump = hop > 0; return
	var p: Vector2 = pl.p; var ar: Rect2 = w.ARENA; winding = 0.0; var best = null
	for q in b.alive(): if q.out and (best == null or absf(q.p.x - p.x) < absf(best.p.x - p.x)): best = q
	if best == null: return
	if pl.ground and pl.ground_s == best.top and see.st in ["lift", "think"]: i.x = signf(best.p.x - p.x) if absf(best.p.x - p.x) > 1.2 else 0.0; _tap(i); return      # carried up: he goes on cutting
	if how == "weave" and pl.ground and see.st == "stuck" and w.ties.carry == null and pl.trap_cd <= 0: i.y = -1.0; i.thread = not last.get("thread", false); return
	if w.ties.carry and pl.a == null and pl.aim and w.ties.why_not(pl.aim) == "": i.thread = true; return
	if how in ["ground"]: i.x = signf(ar.get_center().x - p.x) if absf(ar.get_center().x - p.x) > 6.0 else 0.0
	else:
		var d: float = best.p.x - p.x
		if pl.a:
			i.thread = true; i.x = signf(d); var n: Vector2 = p - pl.a.p; if signf(n.x) == signf(pl.v.x) and absf(atan2(n.x, -n.y)) > 0.75: i.thread = false
		elif pl.ground:
			if cd <= 0 and see.st == "think": hop = 0.3; cd = 0.8
		elif pl.aim and not pl.aim.boss and pl.v.y < 5: i.thread = true
	if pl._near(best.rope()).distance_to(p) < 2.3 and pl.a == null and (pl.hit_t < 0 or pl.hit_done): _tap(i)
