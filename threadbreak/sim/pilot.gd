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
	hist.append([b.st, b.x, b.t, b.face, b.vx]); var lag := int(react / T.DT); if hist.size() > lag + 1: hist.pop_front()
	var see: Array = hist[0]; quiet = maxf(0, quiet - T.DT)
	if style != "air" and _defend(i, see): return
	var how := style; if style == "mix": how = ["air", "ground", "thread"][int(b.fight_t / 6.0) % 3] if not b.soft() else "ground" if pl.ground else "air"
	match how:
		"ground": _ground(i, see)
		"thread": _tricks(i, see)
		_: _air(i, see)
	if quiet > 0: i.hit = false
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
	if k == "tell_charge" and gap < 7: i.x = -signf(d) if absf(p.x - w.ARENA.get_center().x) < 14 else 0.0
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
func _air(i: Dictionary, see: Array) -> void:
	var p: Vector2 = pl.p; var d: float = b.x - p.x; var ar: Rect2 = w.ARENA
	var low: bool = p.y < b.y + 4.0; var danger: bool = see[0] in ["charge", "tell_turn", "gore", "tail"] or see[0] in ["tell_charge", "tell_gore", "tell_tail"] and see[2] > 0.25
	if see[0] in ["tell_gore", "gore", "tell_tail", "tail"] and absf(d) > 7: danger = false
	var shake: bool = see[0] == "tell_shake"
	if shake and absf(d) < 6: _away(i, see, d); return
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
