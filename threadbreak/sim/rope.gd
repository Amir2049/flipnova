extends RefCounted
# THE ROPE IS THE WEAPON (14.0). What he does with somebody while he hangs, falls or flies on his thread. Render-free, a part of sim/weave.gd (wv.rope). Plan: docs/2026-12-31-the-rope-is-the-weapon.md
#   WRECKING BALL  HIT on the swing, somebody ahead: taken between the legs, he swings on with him; who is in the way flies. HIT again, or let go = thrown
#   BUNGEE         DOWN + HIT on a ring: straight down on the thread, everybody round the place goes up, and back to the ring
#   HOOKED KICK    HIT in the air, somebody 3 to 11 m away: the thread catches him and pulls the hero in, feet first. Each of them once in a flight
#   STRUNG UP      UP + let go with a ring above: he hangs from it, and struck he swings into the rest
#   TORN AWAY      THREAD before a shield: it is his now, he whirls it and throws it
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const R := {"swoop": 10.0, "give": 30.0, "under": 1.6, "take": 0.10, "ball_t": 3.2, "ball_r": 0.85, "ball_dmg": 12.0, "ball_v": 1.18, "ball_min": 21.0, "again": 0.5,
	"dive_v": 33.0, "steer": 6.0, "up": 23.0, "deep": 17.0, "shock": 3.4,
	"near": 2.95, "far": 11.0, "cone": 0.30, "hook_v": 34.0, "meet": 1.35, "off": 13.6, "on": 5.0,
	"ring": 11.0, "ring_cone": 0.55, "cord": 2.3, "yank": 0.22, "hang": 7.0, "push": 4.2, "bat": 5.5, "hits": 5}
var pl; var w; var wv
var ball = null; var ball_t := 0.0; var met := {}                      # whom his legs hold, how long, when each one was struck by it
var dive := false; var cord := 0.0                                     # on the way down; how long the thread was before
var swoop = null                                                       # whom he comes down to on the swing
var mark = null; var kicked := []                                      # whom the thread pulls him to; who has had it in this flight
func clear() -> void: drop(); dive = false; mark = null; kicked.clear()
func drop() -> void:
	if ball and ball.st == "snared": ball.st = "air"; ball.t = 0.0; ball.v = Vector2(pl.v.x * 0.4, 2.0); ball.z = 0.0
	ball = null
func tick(i: Dictionary, st: Vector2, dt: float) -> void:
	if pl.ground or pl.line or pl.a and not dive: kicked.clear()
	if dive and (pl.a == null or pl.id != "bungee"): dive = false; if pl.a: pl.length = pl.p.distance_to(pl.a.p)
	if pl.id != "hook": mark = null
	if ball: _swing(i, st, dt)

# ------------------------------------------------------------------ the wrecking ball
## may the leg that meets him on the swing take him along?
func takes(z) -> bool: return w.has("hold") and pl.a != null and ball == null and wv.q == null and z is Object and "kind" in z and z.knots == 0 and z.kind in ["sword", "drop", "shield", "acro"] and (z.st in wv.CAN or z.st in ["rest", "open", "hang", "ripe"])
func take(z) -> void:
	w.director.done(z); if z.ring: w.puppets.leave_ring(z)
	z.grabs = 1; z.hurls = 0; z.lock = false; z.st = "snared"; z.t = 0.0; z.hurt_t = 0.18; ball = z; ball_t = 0.0; met = {z: 0.0}; w.emit("ball", {"p": z.p, "q": z})
func seat() -> Vector2: return pl.p + ((pl.p - pl.a.p).normalized() if pl.a else Vector2.DOWN) * R.under
func _swing(i: Dictionary, st: Vector2, dt: float) -> void:
	if ball.st != "snared": ball = null; return
	ball_t += dt; var was: Vector2 = ball.p; ball.z = 0.0; ball.p = ball.p.lerp(seat(), 1.0 - exp(-26.0 * dt)); ball.v = pl.v; ball.face = pl.face; ball.pp = was
	if pl.a == null or i.hit_p and ball_t > R.take or ball_t > R.ball_t: _let_fly(st); pl.hit_buf = 0.0; return
	var fast: float = pl.v.length(); if fast < 6.0: return
	for z in pl._all():
		if not z.has("foe") or z.what is Object and z.what == ball or not z.r.grow(R.ball_r).has_point(ball.p): continue
		if ball_t - met.get(z.what, -9.0) < R.again: continue
		met[z.what] = ball_t; w.emit("ball_hit", {"p": ball.p, "d": pl.v.normalized()}); pl._feed("ball")
		if z.get("part", "") == "stay": w.stays.cut(z.what, ball.p.y, "whirled", false); continue
		if z.part == "rope": continue
		wv._of(z).struck(z.what, wv.blow("ball", R.ball_dmg + fast * 0.8, 16.0, "launch", true, 0.05), Vector2(signf(pl.v.x + 0.001), 0.25), z.r.get_center(), z.part)
func _let_fly(st: Vector2) -> void:
	var z = ball; ball = null; z.z = 0.0; var d: Vector2 = pl.v.normalized() if pl.v.length() > 3.0 else Vector2(pl.face, 0.1); if st.length() > 0.35: d = (d + st.normalized() * 0.7).normalized()
	d = wv._at_one(z, d); z.thrown = K.A.hurl.dmg; w.puppets.throw_(z, d * maxf(R.ball_min, pl.v.length() * R.ball_v), "hurl"); z.hits = {}; z.to = w.puppets.along(z, d) if st.length() > 0.35 else z.to
	pl._feed("ball"); pl.feat("ball"); w.emit("hurl", {"p": z.p, "d": d, "power": 1.0, "n": 1, "ball": true})

## whom this swing can reach if the thread gives way: somebody in front of him, at a depth where the floor lets him pass
func prey():
	if not w.has("hold") or pl.a == null or ball: return null
	var s: float = signf(pl.v.x); var best = null; var bl: float = R.swoop
	for z in w.puppets.list:
		if not takes(z) and not (z.knots > 0 and z.up()) or z.st in ["come", "snared"]: continue
		var d: Vector2 = z.p - pl.p; var x: float = d.x * s; if x < -0.6 or x > bl or d.y > 3.0 or absf(z.p.x - pl.a.p.x) > (pl.a.p.y - z.p.y) * 1.1 or w.blocked(pl.p, z.p): continue
		bl = x; best = z
	return best
## the thread gives way: he comes down to him
func reach(dt: float) -> void:
	if swoop == null: return
	if pl.id != "swingkick" or pl.hit_done or pl.a == null or not swoop.up(): swoop = null; return
	var to: Vector2 = Vector2(swoop.p.x, maxf(swoop.p.y + 0.35, swoop.y + T.HY + 0.35)); pl.length = move_toward(pl.length, maxf(T.MIN_LEN, to.distance_to(pl.a.p)), R.give * dt)
	var d: Vector2 = to - pl.p; if d.length() < 9.0 and d.length() > 0.3: pl.v = pl.v.lerp(d.normalized() * maxf(pl.v.length(), 17.0), 1.0 - exp(-9.0 * dt))
# ------------------------------------------------------------------ the bungee
func room() -> bool:
	if not w.has("hold") or pl.a == null or pl.a.boss or pl.a.foe or pl.riding or ball or wv.q: return false
	var f: float = w.floor_under(pl.p.x, pl.p.y); return f > -90.0 and pl.p.y - f < R.deep and pl.p.y - f > 2.2
func jump_off() -> void: dive = true; cord = maxf(T.MIN_LEN, pl.want); pl.length = 99.0; pl.v = Vector2(pl.v.x * 0.2, -R.dive_v)
func falls(st: Vector2) -> bool:
	if not dive or pl.a == null or pl.id != "bungee": return false
	pl.v = Vector2(st.x * R.steer, -R.dive_v); return true
func landed() -> bool:
	if not dive or pl.a == null: return false
	var f: float = w.floor_under(pl.p.x, pl.p.y); if pl.p.y - T.HY - f > 0.16: return false
	dive = false; pl.length = pl.p.distance_to(pl.a.p); pl.want = cord; pl.v = Vector2(pl.v.x * 0.5, R.up); pl.hit_t = pl._up() + K.A.bungee.f[1] * K.F + 0.001; pl.safe = maxf(pl.safe, 0.35)
	var o: Dictionary = wv.blow("bungee", K.A.bungee.dmg, K.A.bungee.stg, "pop", true, K.A.bungee.stop * K.F); w.emit("bungee", {"p": Vector2(pl.p.x, f)}); var n: int = wv.shock(Vector2(pl.p.x, f + 0.6), R.shock, o); pl.hit_done = n > 0; if n > 0: pl._feed("bungee"); if n > 1: pl.feat("bungee")
	return true

# ------------------------------------------------------------------ the hooked kick
## who is meant: nobody at arm's length, and one further off where he points
func far_one(st: Vector2):
	if not w.has("hold") or not wv.on() or pl.a or pl.line or pl.ground or wv.q or st.y < -0.6: return null
	var dir: Vector2 = st.normalized() if st.length() > 0.35 else Vector2(pl.face, 0.0); var best = null; var bl := INF
	for z in w.puppets.list:
		if not z.up() or z.st in ["come", "snared", "hurl"] or z.knots > 0 and z.st not in ["rest", "dazed", "open"]: continue
		var d: Vector2 = z.p - pl.p; var l: float = d.length() - (z.half.x if z.knots > 0 else 0.0); if l < R.near: return null
		if z.kind == "shield" and z.ripe <= 0.0 and z.st in ["wait", "tell", "bash"] and d.x * z.face < 0.0 and d.normalized().y > -0.7: continue      # his board would stop the feet: there the thread is the answer
		if l > R.far or z in kicked or d.normalized().dot(dir) < R.cone or w.blocked(pl.p, z.p): continue
		l -= 3.0 * float(z.ripe > 0.0); if l < bl: bl = l; best = z
	return best
func pulled() -> bool:
	if pl.id != "hook" or mark == null or pl.hit_done: return false
	if not mark.up() or mark.st == "snared": mark = null; pl._end(); return false
	if pl.hit_t < pl._up(): pl.v = pl.v * 0.90; return true
	var d: Vector2 = mark.p - pl.p; pl.v = d.normalized() * R.hook_v; pl.hit_dir = d.normalized(); if absf(d.x) > 0.3: pl.face = signf(d.x)
	return true
func meets() -> void:
	if pl.id != "hook" or mark == null or pl.hit_done or pl.hit_t < pl._up(): return
	var z = mark; if pl._near(z.rect()).distance_to(pl.p) > R.meet: return
	mark = null; kicked.append(z); pl.hit_done = true; var d := Vector2(signf(pl.hit_dir.x) if absf(pl.hit_dir.x) > 0.2 else pl.face, 0.2); var o: Dictionary = wv.blow("hook", K.A.hook.dmg, K.A.hook.stg, "launch", z.ripe > 0.0, K.A.hook.stop * K.F)
	w.puppets.struck(z, o, d, z.p, "body"); pl.v = Vector2(d.x * R.on, R.off); pl.dash_ok = true; pl.rise_ok = true; pl.lifts = 0; pl.jumping = false; pl.safe = maxf(pl.safe, 0.22); pl._feed("hook"); if kicked.size() > 1: pl.feat("hook")
	pl.hit_t = maxf(pl.hit_t, pl._up() + K.A.hook.f[1] * K.F); w.emit("hooked", {"p": z.p, "d": d, "n": kicked.size()})

# ------------------------------------------------------------------ strung up
## the ring above him that is meant
func ring_for(st: Vector2):
	if not w.has("hold") or st.y < 0.55: return null
	var best = null; var bl := INF
	for a in w.anchors:
		if not a.on or a.kind != "ring" or a.boss or a.foe or w.puppets.list.any(func(z): return z.st == "strung" and z.ring_a == a): continue
		var d: Vector2 = a.p - pl.p; var l := d.length(); if l > R.ring or l < 2.6 or d.y < 2.0 or d.normalized().dot(st.normalized()) < R.ring_cone or w.blocked(pl.p, a.p): continue
		if l < bl: bl = l; best = a
	return best
func string_up(z, a) -> void:
	w.puppets._fell(z, "strung", z.p); z.st = "strung"; z.t = 0.0; z.ring_a = a; z.pull_a = z.p; z.pull_b = Vector2.ZERO; z.jug = 0; z.v = Vector2.ZERO; z.hits = {}; z.z = 0.0; pl._feed("strung"); pl.feat("strung"); w.emit("strung", {"p": a.p, "q": z})
## pull_b.x: how far he has swung out (rad), pull_b.y: how fast (rad/s)
func hangs(z, dt: float) -> void:
	var a = z.ring_a; var u := clampf(z.t / R.yank, 0, 1); var s: Vector2 = z.pull_b
	s.y += (-T.SWING_G / R.cord * sin(s.x) - 0.5 * s.y) * dt; s.y = clampf(s.y, -12.0, 12.0); s.x = clampf(s.x + s.y * dt, -2.4, 2.4); z.pull_b = s
	var to: Vector2 = a.p + Vector2(sin(s.x), -cos(s.x)) * R.cord; var p1: Vector2 = z.pull_a.lerp(to, u * u); z.v = (p1 - z.p) / dt; z.p = p1
	if u < 1.0: return
	if absf(s.y) * R.cord > R.bat:
		for y in w.puppets.list:
			if y == z or not y.up() or y.st in ["come", "snared"] or z.t - z.hits.get(y, -9.0) < 0.6 or not y.rect().grow(0.6).has_point(z.p): continue
			z.hits[y] = z.t; w.emit("ball_hit", {"p": z.p, "d": z.v.normalized()}); w.puppets.struck(y, wv.blow("ball", 16.0, 14.0, "launch", true, 0.04), Vector2(signf(z.v.x + 0.001), 0.2), y.p, "body")
	if z.t > R.hang or z.jug >= R.hits: z.st = "limp"; z.t = 0.0; z.v = z.v * 0.6; w.emit("string_gone", {"p": a.p})
func pushed(z, o: Dictionary, dir: Vector2, at: Vector2) -> void:
	z.jug += 1; z.hurt_t = 0.18; z.pull_b.y += signf(dir.x if absf(dir.x) > 0.1 else z.p.x - pl.p.x + 0.01) * R.push; w.emit("pup_hit", {"id": z.id, "p": at, "d": dir, "dmg": o.dmg, "heavy": o.heavy, "why": o.id, "stop": o.stop, "last": z.jug >= R.hits, "react": "push", "high": true})

# ------------------------------------------------------------------ torn away
func tears(z) -> bool: return w.has("hold") and z.kind == "shield" and z.st in ["wait", "tell", "bash"]
func tear(z):
	w.director.done(z); z.kind = "sword"; z.bare = true; z.hp = minf(z.hp, w.puppets.life("sword")); z.st = "open"; z.t = 0.0; z.v = Vector2(signf(z.p.x - pl.p.x + 0.01) * 5.0, 0.0); z.grabs = 0
	var d = w.puppets.put("disc", z.p.x - z.face * -0.5, z.y, z.x0, z.x1); d.half = Vector2(0.55, 0.55); d.p = z.p + Vector2(z.face * 0.6, 0.0); d.pp = d.p; w.emit("torn", {"p": d.p, "d": Vector2(z.face, 0)}); pl._feed("torn"); pl.feat("torn"); return d
