extends RefCounted
# THE LIVING THREAD (4.0): what his thread does with somebody at the other end of it, and his reel. Render-free, only where the king is. Plan: docs/2026-12-27-living-thread.md
#   SNARE   THREAD at somebody near: he hangs on it and is whirled round. Let go = thrown, HIT = over the shoulder, DASH = reeled in, JUMP = up with him, or, when he is weak: his string is yours
#           13.0: whoever is struck by him hangs on as well (crew), HIT with another one in front = their heads together, up in the air HIT = down with him. The strong ones only when they kneel
#   STITCH  DASH through them sews them up, HIT draws the thread tight
#   REEL    HIT held: out and back, round the world, or down with him on it. Where it is at this moment: spool()
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const Rope := preload("res://sim/rope.gd")
var rope := Rope.new()      # 14.0: hanging, falling and flying on the thread as a weapon
const W := {"near": 4.6, "far": 6.6, "tall": 3.4, "caught": 0.12, "r": 2.7, "spin": [9.0, 16.0], "full": 0.5, "most": 2.4, "gather": 3, "hook": 0.28, "behind": 0.95, "grow": 0.9, "big": 0.7, "heads": 3.7, "down_v": 30.0, "toss_t": 1.1, "driver_r": 3.4, "whirl_dmg": 9.0, "again": 0.35, "hurl": [19.0, 29.0], "slow": 0.75, "float": -4.0,
	"weak": 0.45, "mate": 12.0, "echo": 0.6, "echo_king": 0.4, "late": 0.07, "beside": 2.1, "arm": 2.7,
	"stitch_t": 4.0, "ripe": 1.3, "stitches": 6, "pull": 0.12, "shock": 3.3, "slam_shock": 2.7, "drive": [2.3, 6.6], "drive_v": 21.0, "run": 4.0, "ahead": 7.5, "meteor_v": 34.0, "toss": 15.0}
const CAN := ["wait", "tell", "hurt", "air", "down", "rest", "open", "lie", "lift", "hurl", "bash", "pulled", "ripe"]      # who rushes at him with the blade cannot be taken: that one is met or left
const AIRY := ["air", "hurl", "pulled"]
var pl; var w
var q = null                  # who hangs on the thread
var t := 0.0; var ang := 0.0; var way := 1.0; var from := Vector2.ZERO; var hits := {}; var turns := 0.0
var up_ := false      # he was in the air when the thread took him: a short press only pulls him back
var crew := []; var tossed = null; var toss_t := 9.0      # who hangs on behind him: {z, from, t}; whom he took up with him
var mate = null; var mate_t := 0.0; var echoes := []      # whose string is his; [blow, s until it, direction, did it land yet]
var sewn := []; var sewn_t := 9.0      # {what, foe, p, t}: in the order he passed them
var reeling := false; var back := false; var rounds := 0      # the knee: he comes flying; the reel is on its way home; how often it went round
func on() -> bool: return w != null and w.king and w.has("weave")
func clear() -> void: rope.pl = pl; rope.w = w; rope.wv = self; rope.clear(); drop(); sewn.clear(); if mate: mate.st = "limp"; mate.t = 0.0; mate = null
	
## he loses whoever hangs there
func drop() -> void:
	rope.drop()
	for c in [q] + crew.map(func(k): return k.z): if c and c.st == "snared": c.st = "air"; c.t = 0.0; c.v = Vector2(0, 3); c.z = 0.0
	crew.clear(); q = null; reeling = false; hits.clear()
func power() -> float: return clampf(t / W.full, 0.0, 1.0)

# ------------------------------------------------------------------ who is meant
func _foes() -> Array: return w.puppets.list
## his own throw flies until it lands, and nobody is caught more than twice before he has touched the floor: otherwise one puppet is enough for ever
func can(z) -> bool: return z.st == "open" if z.knots > 0 else z.st in CAN and not (z.st == "hurl" and z.how == "hurl") and not (z.st in AIRY and z.grabs >= 2) and z.kind not in ["hang", "acro", "disc"] and not (z.kind == "shield" and not w.has("hold") and z.st in ["wait", "tell", "bash"] and (pl.p.x - z.p.x) * z.face > 0)
## whom THREAD would take now. On the floor whoever stands near in front of him; UP always means a ring; in the air only who is in the air too, or when there is no ring
func meant(st: Vector2):
	if pl.air.ring_first(): return null
	if not on() or q or pl.a or pl.line or pl.stun > 0 or pl.lift_t > 0 or st.y > 0.55 or pl.point.length() > 0.4 or w.ties.carry or pl.aim and pl.aim.wrist: return null
	var best = null; var bl := INF; var gap_: bool = not pl.ground and w.floor_under(pl.p.x, pl.p.y) < pl.stood - T.HY - 3.0      # nothing under him: THREAD is his life, not a blow
	for z in _foes():
		if not can(z): continue
		var d: Vector2 = z.p - pl.p; var l := d.length(); var flies: bool = z.st in AIRY or z.struck_t < 0.8; if l > (W.far if flies or z.knots > 0 else W.near) or absf(d.y) > W.tall + (1.6 if flies else 0.0): continue
		if not pl.ground and pl.aim and (not flies or gap_): continue
		var s: float = signf(st.x) if absf(st.x) > 0.3 else pl.face; if d.x * s < -0.8 and not (flies and l < 3.0): continue
		if w.blocked(pl.p, z.p): continue
		l -= 1.5 * float(flies); if l < bl: bl = l; best = z
	return best
func snare(st: Vector2) -> bool:
	var z = meant(st); if z == null: return false
	if rope.tears(z) and (pl.p.x - z.p.x) * z.face > 0: z = rope.tear(z)
	up_ = pl.air.recalls(z); z.grabs = z.grabs + 1 if z.st in AIRY else 1; q = z; w.director.done(z); from = z.p; z.st = "snared"; z.t = 0.0; z.hurls = 0; t = 0.0; turns = 0.0; hits.clear(); reeling = false; way = signf(z.p.x - pl.p.x) if absf(z.p.x - pl.p.x) > 0.1 else pl.face; ang = 0.0; pl.face = way; crew.clear()
	w.emit("snare", {"p": z.p, "q": z}); return true

# ------------------------------------------------------------------ every step
func tick(i: Dictionary, st: Vector2, dt: float) -> void:
	sewn_t += dt; for z in sewn: z.t += dt
	sewn = sewn.filter(func(z): return z.t < W.stitch_t and (not z.foe or z.what.up() and not z.what.done)); _mate(dt)
	if pl.dash_t > 0 and on(): _sew()
	rope.tick(i, st, dt); toss_t += dt; if toss_t > W.toss_t or pl.ground and toss_t > 0.2: tossed = null
	if q == null: return
	if q.st != "snared": q = null; drop(); return
	t += dt; for c in crew: c.t += dt
	crew = crew.filter(func(c): return c.z.st == "snared")
	if pl.id == "driver": _down_with(dt); return
	if pl.id == "clash": _heads(); return
	if pl.id == "slam": _over(dt); return
	if reeling: _reel(dt); return
	_whirl(dt)
	if q.kind == "disc":
		if i.jump_p or i.dash_p or i.hit_p or not i.thread or t > W.most: pl.hit_buf = 0.0; pl.dbuf = 0.0; _hurl(st)
		return
	if i.jump_p: _up_with(); return
	if i.dash_p: reeling = true; from = q.p; pl.dbuf = 0.0; w.emit("reel_in", {"p": q.p}); return
	if i.hit_p: from = q.p; pl.hit_buf = 0.0; other = _in_front(way_to(st)); pl._begin("clash" if other else "slam", Vector2(way_to(st), 0)); return
	if not i.thread and up_ and t < pl.air.L.recall: var z = q; q = null; pl.air.recall(z); return
	if not i.thread or t > W.most: _hurl(st)
func shields() -> bool: return rope.ball != null or rope.dive or q != null and t > W.caught and not reeling and pl.id not in ["slam", "clash", "driver"]      # a body flies round him: the small ones do not get in
func way_to(st: Vector2) -> float: return signf(st.x) if absf(st.x) > 0.3 else pl.face
var other = null
## another one stands in front of him, near enough for a head
func _in_front(d: float):
	var best = null; var bl: float = W.heads
	for z in _foes(): if z != q and z.up() and z.st not in ["come", "snared", "hurl", "flip"] and absf(z.p.y - z.half.y - pl.p.y + T.HY) < 1.4: var x: float = (z.p.x - pl.p.x) * d - (z.half.x if z.knots > 0 else 0.0); if x > 0.3 and x < bl: bl = x; best = z
	return best
func wide() -> float: return W.r + W.grow * clampf(t / W.most, 0.0, 1.0) + (W.big if q and q.knots > 0 else 0.0)
func at(a: float) -> Vector2: return pl.p + Vector2(cos(a) * wide() * way, 0.75 + (0.6 if q and q.knots > 0 else 0.0) + 0.30 * sin(a))
func _whirl(dt: float) -> void:
	var u := clampf(t / W.caught, 0, 1); ang += lerpf(W.spin[0], W.spin[1], power()) * dt * u; var to := at(ang); q.p = from.lerp(to, u) if u < 1.0 else to; q.z = sin(ang) * wide(); q.v = Vector2(-sin(ang) * way, 0) * 20.0; q.face = -way
	for k in crew.size():      # they hang on behind him, one after the other
		var c: Dictionary = crew[k]; var a: float = ang - W.behind * (k + 1); var cu := clampf(c.t / 0.14, 0, 1); c.z.p = c.from.lerp(at(a), cu); c.z.z = sin(a) * wide() * cu; c.z.v = Vector2(-sin(a) * way, 0) * 20.0; c.z.face = -way
	turns = ang / TAU; if u < 1.0: return
	for k in crew.size(): if absf(crew[k].z.z) < 1.5: _sweeps(crew[k].z)
	if absf(q.z) > 1.5: return
	_sweeps(q)
func _sweeps(q) -> void:      # what the body meets on its way round
	var d := Vector2(signf(q.p.x - pl.p.x), 0.25)
	for z in pl._all():
		var key = z.what if not z.what is String else "beast"; if z.has("foe") and (z.what == q or z.what is Object and "st" in z.what and z.what.st == "snared") or t - hits.get(key, -9.0) < W.again or not z.r.grow(0.75).has_point(q.p): continue
		hits[key] = t; var o := blow("flail", W.whirl_dmg * (1.0 + 0.5 * power()), 6.0, "launch"); q.hp = maxf(1.0, q.hp - 3.0); w.emit("whirl_hit", {"p": q.p, "d": d})
		if z.get("part", "body") == "rope": continue
		if z.has("foe") and z.part == "body" and _hooks(z.what): continue
		if z.get("part", "") == "stay": w.stays.cut(z.what, q.p.y, "whirled", false)
		elif z.has("foe"): _of(z).struck(z.what, o, d, z.r.get_center(), z.part)
		else: pl.strike.call(z.what, o, d, pl._near(z.r))
## he hangs on too: there is a whole string of them
func _hooks(z) -> bool:
	if not on() or t < W.hook or crew.size() >= W.gather or z.knots > 0 or z.kind in ["hang", "hand"] or not can(z): return false
	w.director.done(z); z.hp = maxf(1.0, z.hp - W.whirl_dmg); z.hurt_t = 0.18; z.st = "snared"; z.t = 0.0; z.grabs = 1; z.hurls = 0; z.lock = false; crew.append({"z": z, "from": z.p, "t": 0.0}); w.emit("hook", {"p": z.p, "n": crew.size() + 1}); pl._feed("hook"); return true
## whoever hangs on behind flies after him
func _loose(d: Vector2, v: float) -> void:
	var all := crew.map(func(c): return c.z); crew.clear()
	for k in all.size():
		var z = all[k]; var a: float = [0.10, -0.08, 0.20][k % 3] * signf(d.x + 0.001); z.z = 0.0; z.p = pl.p + Vector2(d.x * (0.5 - 0.5 * k), 0.8 + d.y * 0.5 + 0.35 * k); z.thrown = K.A.hurl.dmg * 0.6; w.puppets.throw_(z, d.rotated(a) * v * (0.92 - 0.07 * k) + Vector2(0, 3.0 + k), "hurl"); w.emit("loosed", {"p": z.p, "d": d, "n": k + 2})
	for z in all: for y in all: z.hits[y] = true
func _of(z: Dictionary): return w.stage if z.part == "drum" else w.props if z.part == "prop" else w.puppets      # a drum is a thing of the stage
func blow(id: String, dmg: float, stg: float, react: String, heavy := false, stop := 0.05) -> Dictionary: return {"id": id, "dmg": dmg * (1.0 + K.FLOW * pl.flow), "stg": stg, "most": dmg * K.MOST, "heavy": heavy, "power": 0.0, "dive": 0.0, "fresh": false, "fast": false, "stop": stop, "react": react}
func _hurl(st: Vector2) -> void:
	var z = q; var k := power(); q = null; z.z = 0.0; var d := st.normalized() if st.length() > 0.35 else _toward(z); if pl.ground and d.y < 0.0: d = Vector2(signf(d.x) if absf(d.x) > 0.2 else pl.face, 0.0)
	if st.length() > 0.35: d = _at_one(z, d)
	var ring_ = rope.ring_for(st) if z.knots == 0 and z.kind != "disc" else null; if ring_: pl.hit_buf = 0.0; pl._begin("hurl", d); rope.string_up(z, ring_); _loose(Vector2(pl.face, 0.2), lerpf(W.hurl[0], W.hurl[1], k)); return
	pl.hit_buf = 0.0; pl._begin("hurl", d); z.p = pl.p + Vector2(d.x * 1.3, 0.6 + d.y + (z.half.y - T.HY if z.knots > 0 else 0.0)); z.thrown = K.A.hurl.dmg * (0.75 + 0.5 * k); w.puppets.throw_(z, d * lerpf(W.hurl[0], W.hurl[1], k) + Vector2(0, 3.0), "hurl"); if st.length() > 0.35: z.to = w.puppets.along(z, d)
	pl._feed("hurl"); w.emit("hurl", {"p": z.p, "d": d, "power": k, "n": crew.size() + 1}); var mine := crew.map(func(c): return c.z); _loose(d, lerpf(W.hurl[0], W.hurl[1], k)); for y in mine: z.hits[y] = true; y.hits[z] = true
## pointed about at one of them: right at him
func _at_one(z, d: Vector2) -> Vector2:
	var best := 16.0; var out := d
	for g in _foes():
		if g == z or not g.up() or g.st in ["come", "snared"]: continue
		var to: Vector2 = g.p - pl.p; var l := to.length(); if l < best and to.normalized().dot(d) > 0.80 and not w.blocked(pl.p, g.p): best = l; out = to.normalized()
	return out
## nobody points anywhere: at the nearest of them in front of him, or the king
func _toward(z) -> Vector2:
	var best := INF; var d := Vector2(pl.face, 0.1)
	for g in pl._all():
		if g.has("foe") and g.what == z or not (g.has("foe") or g.what is String) or g.get("part", "") in ["stay", "prop"]: continue
		var to: Vector2 = g.r.get_center() - pl.p; var l := to.length() + (6.0 if to.x * pl.face < 0 else 0.0); if l < best and l < 16.0: best = l; d = to.normalized()
	return d
func _over(_dt: float) -> void:      # from where he is, over the head, into the floor on the other side of it
	var up: float = pl._up(); var u := clampf(pl.hit_t / up, 0, 1); var d: float = pl.hit_dir.x; var a0: Vector2 = from - pl.p; var b0 := Vector2(d * 2.3, 0.25); var top := Vector2(-d * 0.2, 3.1)
	q.z = lerpf(q.z, 0.0, 0.2); q.p = pl.p + (a0.lerp(top, minf(1.0, u * 1.7)) if u < 0.59 else top.lerp(b0, (u - 0.59) / 0.41)); if u < 1.0: return
	var z = q; q = null; z.z = 0.0; z.st = "air"; z.t = 0.0; var fl: float = w.floor_under(z.p.x, z.p.y); var low: bool = absf(z.p.y - z.half.y - fl) < 1.6 and pl.ground or z.knots > 0
	for c in crew: c.z.st = "air"; c.z.t = 0.0; c.z.z = 0.0; c.z.p = z.p + Vector2(-d * 0.7, 0.8); c.z.v = Vector2(d * 5.0, 9.0)
	crew.clear()
	pl.hit_done = true; pl.dash_ok = true; pl._feed("slam"); z.jug = 0
	if low: z.p.y = fl + z.half.y; z.y = fl if fl > -90 else z.y; w.emit("slam", {"p": Vector2(z.p.x, fl)}); _into(z, blow("slam", K.A.slam.dmg, K.A.slam.stg, "pop", true, K.A.slam.stop * K.F), Vector2(d, -1), z.p, "body"); shock(Vector2(z.p.x, fl + 0.7), W.slam_shock, blow("slam", K.A.slam.dmg * 0.55, K.A.slam.stg, "pop"), z)
	else: pl.v.y = maxf(pl.v.y, 8.0); w.puppets.struck(z, blow("slam", K.A.slam.dmg * 0.6, 8.0, "spike", true, K.A.slam.stop * K.F), Vector2(d * 0.4, -1), z.p, "body")
func _into(z, o: Dictionary, d: Vector2, p: Vector2, part: String) -> void:      # the end of it for a small one; for a strong one a knot
	if z.knots > 0: z.v = d * 8.0; w.strong.knot(o.id)
	else: w.puppets.struck(z, o, d, p, part)
## his head against the head of the next one
func _heads() -> void:
	var up: float = pl._up(); var u := clampf(pl.hit_t / up, 0, 1); var d: float = pl.hit_dir.x
	if other == null or not other.up() or other.st in ["snared", "gone"]: other = null; pl.id = "slam"; return
	var to: Vector2 = other.p + Vector2(-d * (other.half.x + 0.35), minf(0.4, other.half.y - q.half.y + 0.3)); var back: Vector2 = pl.p + Vector2(-d * 2.2, 1.7); q.z = lerpf(q.z, 0.0, 0.25); q.p = from.lerp(back, smoothstep(0, 1, u / 0.45)) if u < 0.45 else back.lerp(to, pow((u - 0.45) / 0.55, 1.6)); if u < 1.0: return
	var z = q; var y = other; q = null; other = null; z.z = 0.0; z.st = "air"; z.t = 0.0; z.v = Vector2.ZERO; pl.hit_done = true; pl.dash_ok = true; pl._feed("clash"); pl.feat("clash"); w.emit("clash", {"p": (z.p + y.p) * 0.5, "d": Vector2(d, 0)})
	var o := blow("clash", K.A.clash.dmg, K.A.clash.stg, "launch", true, K.A.clash.stop * K.F); w.puppets.struck(y, o, Vector2(d, 0.2), y.p, "body"); _loose(Vector2(d, 0.0), 22.0); _into(z, blow("clash", K.A.clash.dmg * 0.8, 10.0, "pop"), Vector2(-d * 0.3, 1), z.p, "body")
## up with him, and down with him: turning, his head first
func driver() -> bool: return tossed != null and q == null and not pl.ground and pl.a == null and toss_t > 0.08 and tossed.st == "air" and tossed.p.distance_to(pl.p) < W.driver_r and w.floor_under(pl.p.x, pl.p.y) > -90.0
func _down_with(dt: float) -> void: q.z = 0.0; q.p = q.p.lerp(pl.p + Vector2(0, -0.9 - 0.4 * float(q.knots > 0)), 1.0 - exp(-30.0 * dt)); q.v = pl.v; q.face = pl.face
func _reel(dt: float) -> void:
	var to: Vector2 = pl.p + Vector2(way * 0.8, 0.3); q.z = move_toward(q.z, 0, 20 * dt); q.p = q.p.move_toward(to, 34.0 * dt); if pl.id != "knee" and q.p.distance_to(to) < 3.2: pl._begin("knee", Vector2(way, 0.6).normalized())
	if q.p.distance_to(to) > 0.7 and t < W.most + 0.6: return
	var z = q; q = null; reeling = false; z.z = 0.0; z.st = "air"; z.t = 0.0; z.v = Vector2.ZERO; if pl.id != "knee": pl._begin("knee", Vector2(way, 0.6).normalized())
	pl.hit_t = maxf(pl.hit_t, pl._up()); pl.hit_done = true; pl.dash_ok = true; pl.dash_cd = 0.0; pl.rise_ok = true; pl.lifts = 0; pl._feed("knee"); if pl.a == null: pl.v = Vector2(way * 4.0, 12.5); pl.ground = false; pl.jumping = false
	_loose(Vector2(way, 0.25), 20.0); _into(z, blow("knee", K.A.knee.dmg, 9.0, "up", false, K.A.knee.stop * K.F), Vector2(way * 0.5, 1), z.p, "body")
func _up_with() -> void:
	var z = q; q = null; z.z = 0.0; pl.jbuf = 0.0; _loose(Vector2(way, 0.25), 20.0)
	if z.hp <= float(w.puppets.life(z.kind)) * W.weak and z.kind in ["sword", "drop"] and mate == null:
		w.puppets._fell(z, "taken", z.p); z.st = "mate"; z.t = 0.0; mate = z; mate_t = W.mate; echoes.clear(); pl._feed("mate"); pl.feat("mate"); w.emit("taken", {"p": z.p, "q": z}); return
	z.st = "air"; z.t = 0.0; z.jug = 0; z.p = pl.p + Vector2(way * 1.5, 0.6); z.v = Vector2(way * 0.6, W.toss); if pl.a == null: pl.v.y = W.toss; pl.ground = false; pl.jumping = false; pl.coyote = 0.0
	pl.rise_ok = true; pl.dash_ok = true; tossed = z; toss_t = 0.0; w.emit("tossed", {"p": z.p})
## everybody round a place on the floor feels it
func shock(c: Vector2, r: float, o: Dictionary, but = null) -> int:
	var n := 0
	for z in pl._all():
		if z.has("foe") and (z.what == but or z.part != "body") or not (z.has("foe") or z.what is String): continue
		var e: Vector2 = Vector2(clampf(c.x, z.r.position.x, z.r.end.x), clampf(c.y, z.r.position.y, z.r.end.y)); if e.distance_to(c) > r: continue
		n += 1; var d := Vector2(signf(e.x - c.x + 0.001) * 0.6, 1.0).normalized()
		if z.has("foe"): w.puppets.struck(z.what, o, d, e, "body")
		else: pl.strike.call(z.what, o, d, e)
	return n

# ------------------------------------------------------------------ the needle
func _sew() -> void:
	var r: Rect2 = pl.body().grow(0.35).merge(Rect2(pl.prev - Vector2(T.HX, T.HY), Vector2(T.HX, T.HY) * 2))
	for z in pl._all():
		if sewn.size() >= W.stitches: return
		var foe: bool = z.has("foe"); if not foe and not z.what is String or foe and z.part != "body" or not z.r.intersects(r): continue
		var key = z.what if foe else "beast"; if sewn.any(func(s): return typeof(s.key) == typeof(key) and s.key == key): continue
		sewn.append({"what": z.what, "key": key, "foe": foe, "p": pl._near(z.r), "t": 0.0}); sewn_t = 0.0; pl.free_dash = true; w.emit("stitch", {"p": pl._near(z.r), "n": sewn.size()})
func ripe() -> bool: return on() and not sewn.is_empty() and sewn_t < W.ripe
func side() -> float: return signf(sewn.reduce(func(x, s): return x + where(s).x, 0.0) / sewn.size() - pl.p.x + 0.001)
## where a stitch is now
func where(s: Dictionary) -> Vector2:
	if s.foe: return s.what.p
	for z in pl._all(): if z.what is String and z.what == s.what: return pl._near(z.r)
	return s.p
func pull() -> void:
	var all := sewn.duplicate(); sewn.clear(); sewn_t = 9.0; var d := Vector2(pl.hit_dir.x, 0); var k: float = 1.0 + 0.25 * (all.size() - 1); var i := 0; w.emit("draw", {"p": pl.p, "n": all.size(), "at": all.map(func(s): return where(s))})
	for s in all:
		var o := blow("draw", K.A.draw.dmg * k, K.A.draw.stg * k, "push", true, K.A.draw.stop * K.F)
		if not s.foe: pl.strike.call("rope" + s.what.right(1) if s.what.begins_with("body") else s.what, o, d, where(s)); continue      # sewn to his hand: the pull goes up into the rope
		var z = s.what; if not z.up(): continue
		if z.kind == "shield" and z.st in ["wait", "tell", "bash"]: z.st = "open"; z.t = 0.0      # the thread went round it
		w.puppets.struck(z, o, -d, z.p, "body"); if not z.up() or z.kind == "hang": continue
		z.st = "pulled"; z.t = 0.0; z.pull_a = z.p; z.pull_b = Vector2(pl.p.x + d.x * (1.6 + 0.4 * i), z.p.y); i += 1
	if all.size() > 1: pl.feat("draw")
	pl.hit_done = true; pl._feed("draw")

# ------------------------------------------------------------------ the reel
## where it is: out and back, or round him. Seen and felt in the same place
func spool() -> Vector2:
	var u: float = clampf((pl.hit_t - pl._up()) / (K.A[pl.id].f[1] * K.F), 0, 1)
	if pl.id == "world": var a: float = PI * 0.5 - pl.face * (u * TAU * 2.0 + 0.4); return pl.p + Vector2(cos(a), sin(a)) * 2.7 * smoothstep(0.0, 0.12, u)
	var far: float = sin(PI * pow(u, 0.8)) * (K.A.yoyo.reach - 0.8); return pl.p + pl.hit_dir * far
## the second hit: on its way back, on its second round
func again() -> void:
	var u: float = (pl.hit_t - pl._up()) / (K.A[pl.id].f[1] * K.F); if back or u < 0.42 or u > 1.0: return
	back = true; for k in pl.struck.keys(): if not w.ties.things.has(k): pl.struck.erase(k)
	w.emit("reel_back", {"p": spool()})
func began(k: String) -> void:
	back = false; rope.swoop = rope.prey() if k == "swingkick" else null; if k == "bungee": rope.jump_off()
	if k == "driver" and tossed: q = tossed; tossed = null; q.st = "snared"; q.t = 0.0; t = 0.0; reeling = false; crew.clear()
	if mate and K.A.has(k) and k not in ["break", "grapple", "sling"]: echoes.append([k, (K.A[k].f[0] + 1.0) * K.F + W.late, pl.hit_dir])
## he comes down on it
func falls() -> bool: return pl.id in ["meteor", "driver"] and pl.hit_t > pl._up() and pl.hit_t < pl._up() + K.A[pl.id].f[1] * K.F
func landed() -> void:
	if pl.id == "driver":
		pl.hit_t = pl._up() + K.A.driver.f[1] * K.F + 0.001; pl.hit_done = true; pl.dash_ok = true; pl._feed("driver"); pl.feat("driver"); if q == null: return
		var z = q; var fl: float = pl.p.y - T.HY; q = null; z.z = 0.0; z.st = "air"; z.t = 0.0; z.jug = 0; z.p = Vector2(pl.p.x + pl.face * 0.9, fl + z.half.y); w.emit("drive_in", {"p": Vector2(pl.p.x, fl)}); _into(z, blow("driver", K.A.driver.dmg, K.A.driver.stg, "spike", true, K.A.driver.stop * K.F), Vector2(pl.face, -1), z.p, "body"); shock(Vector2(pl.p.x, fl + 0.6), W.shock, blow("driver", K.A.driver.dmg * 0.5, K.A.driver.stg, "pop"), z); pl.v = Vector2(-pl.face * 3.0, 9.0); return
	var o := blow("meteor", K.A.meteor.dmg * lerpf(0.8, 1.2, clampf((pl.high - pl.p.y) / 8.0, 0, 1)), K.A.meteor.stg, "pop", true, K.A.meteor.stop * K.F); var at_: Vector2 = pl.p - Vector2(0, T.HY); w.emit("meteor", {"p": at_, "n": 0}); var n := shock(at_ + Vector2(0, 0.6), W.shock, o)
	pl.hit_done = n > 0; if n > 0: pl.air.hold_on("meteor"); pl.hit_t = pl.up_live() + 0.001
	else: pl.air.missed_it()
	if true: if n > 0: pl._feed("meteor"); pl.dash_ok = true

# ------------------------------------------------------------------ which blow
func gap(far: float, d: float) -> float:      # m to the nearest in front of him on his height, INF = nobody
	var best := INF
	for z in pl._all():
		if not (z.has("foe") or z.what is String) or z.get("part", "") == "rope": continue
		var e: Vector2 = pl._near(z.r); var x: float = (e.x - pl.p.x) * d; if x > -0.2 and x < far and absf(e.y - pl.p.y) < 1.3 and x < best and not w.blocked(pl.p, e): best = x
	return best
func kick_at(st: Vector2) -> bool:
	if not on() or absf(pl.v.x) < W.run or st.x * pl.v.x <= 0.0: return false
	var g := gap(W.drive[1], signf(pl.v.x)); return g > W.drive[0] and g < W.drive[1]
## on the thread: will he meet somebody small?
func ahead() -> bool:
	if not on() or pl.a == null or pl.a.boss or (pl.v - pl.a.v).length() < 7.0: return false
	if rope.prey() != null: return true
	for z in _foes():
		if not z.up() or z.st in ["come", "snared"]: continue
		var d: Vector2 = z.p - pl.p; if d.length() < 2.2 or d.length() < W.ahead and d.normalized().dot(pl.v.normalized()) > 0.55: return true
	return false

# ------------------------------------------------------------------ whose string is his
func _mate(dt: float) -> void:
	if mate == null: return
	if mate.st != "mate" or mate.done: mate = null; return
	mate_t -= dt; if mate_t <= 0 or not on(): mate.st = "limp"; mate.t = 0.0; mate.v = Vector2.ZERO; w.emit("mate_gone", {"p": mate.p, "why": "time"}); mate = null; return
	var to := Vector2(pl.p.x - pl.face * W.beside, pl.p.y + mate.half.y - T.HY); if not echoes.is_empty(): to.x = pl.p.x + echoes[0][2].x * 1.9
	var d: Vector2 = to - mate.p; mate.v = d * 9.0; mate.p += d * (1.0 - exp(-9.0 * dt)); mate.face = pl.face; mate.t += dt; mate.act_t += dt
	for e in echoes: e[1] -= dt
	while not echoes.is_empty() and echoes[0][1] <= 0: var e: Array = echoes.pop_front(); _echo(e[0], e[2])
func _echo(k: String, d: Vector2) -> void:
	var a: Dictionary = K.A[k]; mate.act = k; mate.act_t = 0.0; w.emit("mate_swing", {"p": mate.p, "d": d, "id": k}); var n := 0
	for z in pl._all():
		if not (z.has("foe") or z.what is String) or z.get("part", "") == "rope" and z.has("foe") or n >= 3: continue
		var e := Vector2(clampf(mate.p.x, z.r.position.x, z.r.end.x), clampf(mate.p.y, z.r.position.y, z.r.end.y)); if e.distance_to(mate.p) > W.arm: continue
		n += 1; var o := blow("mate", a.dmg * (W.echo if z.has("foe") else W.echo_king), a.stg * W.echo_king, a.get("react", K.REACT.get(k, "push")), false, 0.02); o.mate = true
		if z.get("part", "") == "stay": w.stays.cut(z.what, e.y, "mate", false)
		elif z.has("foe"): _of(z).struck(z.what, o, d, e, z.part)
		else: pl.strike.call(z.what, o, d, e)
## the blow that was meant for him
func save() -> bool:
	if mate == null: return false
	var z = mate; mate = null; echoes.clear(); z.p = pl.p + Vector2(0, 0.2); z.st = "limp"; z.t = 0.0; z.v = Vector2(-pl.face * 5.0, 9.0); pl.safe = maxf(pl.safe, 0.8); w.emit("mate_gone", {"p": z.p, "why": "saved"}); return true
