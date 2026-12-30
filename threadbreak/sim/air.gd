extends RefCounted
# OUT OF THE SWING AND IN THE AIR (16.0). Render-free, a part of sim/player.gd (pl.air). Plan and numbers: docs/2026-12-31-kick-and-lane.md
#   FLYING KICK   let go of the thread and HIT before he lands: he flies on with what the swing gave him, foot first. The stick bends the way; back = he takes it back
#                 on him: left alone he springs up off him, stick on = through and on, THREAD = the next ring.  Past him: he comes down and is free at once
#   SNIP          the same, but one of his ropes is meant: stick up, or nobody else before it
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const A := {"fresh": 1.7, "slow": 7.5, "far": 17.5, "cone": 0.35, "v": [21.0, 27.0], "gain": 1.05, "turn": 4.6, "steer": 5.0, "off": Vector2(2.6, 12.5), "on": Vector2(9.6, 5.0), "back": Vector2(-6.0, 11.0), "drop": 0.55,
	"snip": 7.5, "snip_up": 20.0, "snip_v": 15.5, "push": [13.0, 0.45, 5.5]}
# --- THE LANE: one of them goes up (UPPER: UP + HIT, his feet stay). Then THREAD, short = back to him, JUMP = after him, nothing = he flies where the stick pointed, into whoever stands there
#   in the air: DASH = through him, DOWN + HIT short = off him, DOWN and forward + HIT = the foot down on the slant, DOWN + HIT held = with all of it. A blow met, then HIT = he is thrown where the stick points
#   HOLD: a heavy one stops the two it is about for a moment, nobody else, and what is pressed in it counts afterwards
const L := {"up": 15.6, "arm": 2.9, "arc": [8.0, 12.0], "arc_far": 9.0, "free": Vector2(8.5, 11.5), "over": Vector2(9.0, 12.5), "g": 26.0, "chase_t": 1.0, "chase_far": 7.0, "chase_v": 21.0, "beside": Vector2(1.15, 0.35), "recall": 0.26, "back": Vector2(1.7, 1.0), "back_t": 0.16, "back_up": 7.0,
	"near": 5.0, "turn": 8.0, "sink": -3.5, "dive_v": 27.0, "dive_cone": 0.55, "dive_far": 7.5, "low": 1.3, "above": Vector2(1.35, 1.35), "draw": 0.42, "miss": 0.20, "off": Vector2(3.0, 12.5),
	"hold": {"upper": 0.045, "through": 0.03, "dive": 0.09, "toss": 0.09, "meteor": 0.10}, "forget": 0.34}
var extra := 0.0      # s that a miss holds him longer
var meant := Vector2.ZERO      # where the stick was when the blow began: counts when it is let go of before the contact
var hold := 0.0; var lifted = null; var lift_t := 9.0; var after := 9.0; var draw := 0.0; var pressed_t := 9.0      # s they stand still; who went up, how long ago; s since he went after him; how long the stone is drawn; s since HIT was pressed
var pl; var w
var loose := 9.0; var kicked := []; var v0 := 0.0; var missed := false      # s since he let go of a thread; who has had his foot in this flight; how fast he came
func clear() -> void: hold = 0.0; lifted = null; lift_t = 9.0; after = 9.0; draw = 0.0; pressed_t = 9.0; loose = 9.0; kicked.clear(); v0 = 0.0; missed = false
func on() -> bool: return w.has("kick") and pl.wv.on()
func let_go() -> void: loose = 0.0; kicked.clear()
func tick(dt: float) -> void:
	loose += dt; lift_t += dt; after += dt; pressed_t += dt
	if lifted and (not lifted.up() or lifted.st not in ["air", "pulled"] or lift_t > 0.15 and lifted.v.y <= 0.0 and lifted.p.y - lifted.half.y - lifted.y < 0.5): lifted = null
	if not pl.ground and not pl.line: return
	loose = 9.0; kicked.clear(); if pl.id == "dive" and pl.hit_t > pl._up() and pl.hit_t < pl.up_live(): pl.hit_t = pl.up_live() + 0.001; pl.v.x *= 0.35; w.emit("dived", {"p": pl.p - Vector2(0, T.HY), "hit": pl.hit_done})
	if pl.id == "flykick" and pl.hit_t > pl._up(): pl._end()      # the floor: it is over, his hands are free. The cut goes on: he runs through the rope
func flies() -> bool: return on() and pl.a == null and pl.line == null and not pl.ground and loose < A.fresh and pl.v.length() > A.slow and pl.wv.q == null

# ------------------------------------------------------------------ whom, and what: the rope or the guard
func side(st: Vector2) -> float: return signf(st.x) if absf(st.x) > 0.5 else signf(pl.v.x) if absf(pl.v.x) > 1.0 else pl.face
func guard(st: Vector2):
	if not flies(): return null
	var s: float = side(st); if s * pl.v.x < 0.0: return null
	var best = null; var bl := INF; var way: Vector2 = Vector2(s * maxf(absf(pl.v.x), 6.0), minf(pl.v.y, 0.0) - 8.0).normalized()
	for z in w.puppets.list:
		if not z.up() or z.st in ["come", "snared"] or z in kicked: continue
		var d: Vector2 = z.p - pl.p; var l := d.length(); if d.x * s < 0.9 or l > A.far or d.normalized().dot(way) < A.cone or w.blocked(pl.p, z.p): continue
		l -= pl.mind.kept(z); if l < bl: bl = l; best = z
	return best
func rope(st: Vector2):
	if not on() or pl.a or pl.line or pl.ground or pl.wv.q or absf(pl.v.x) < A.slow and loose > A.fresh: return null
	var s: float = side(st); var best = null; var bl: float = A.snip_up if st.y > 0.5 else A.snip
	for z in w.stays.list:
		var x: float = (z.x - pl.p.x) * s; if z.cut or x < 0.2 or x > bl or pl.p.y < z.y0 + 0.3 or pl.p.y > z.y0 + w.stays.TALL - 1.0: continue
		bl = x; best = z
	return best
## the blow out of a flight, or {} = nothing of the kind
func pick(st: Vector2) -> Dictionary:
	if not on(): return {}
	if st.y < -0.45: return _dive(st)
	var g = guard(st); var r = rope(st); if g and r and st.y <= 0.5: var a: float = absf(g.p.x - pl.p.x) - pl.mind.kept(g); var b: float = absf(r.x - pl.p.x) - pl.mind.kept(r) + 1.5; if a <= b: r = null
	if r: return {"id": "snip", "who": r, "d": Vector2(signf(r.x - pl.p.x), 0.0), "at": Vector2(r.x, clampf(pl.p.y, r.y0 + 1.5, r.y0 + 20.0))}
	if g and st.y <= 0.6: return {"id": "flykick", "who": g, "d": (g.p - pl.p).normalized(), "at": g.p}
	return {}
func word(id: String, who) -> String: return {"upper": "LAUNCH", "dive": "KICK DOWN", "toss": "THROW HIM", "bounce": "BOUNCE"}.get(id, "") if pl.mind.is_pup(who) else ""

# ------------------------------------------------------------------ the lane: up with him
static func light(z) -> bool: return z != null and z is Object and "knots" in z and z.knots == 0 and z.kind in ["sword", "drop", "hand"] or z != null and z is Object and "knots" in z and z.kind == "shield" and z.st == "open"
## who stands near enough to be sent up
func to_lift(st: Vector2):
	if not on() or not pl.ground or pl.wv.q or pl.line or pl.a: return null
	var best = null; var bl: float = L.arm
	for z in w.puppets.list:
		if not light(z) or not z.up() or z.st in ["come", "snared", "cut", "bash", "hurl"] or absf(z.p.y - pl.p.y) > 1.8 or w.blocked(pl.p, z.p): continue
		var x: float = z.p.x - pl.p.x; var l: float = absf(x) + (1.2 if x * pl.face < -0.3 and absf(st.x) < 0.3 else 0.0) - pl.mind.kept(z); if l < bl: bl = l; best = z
	return best
## where he flies: straight up, or where the stick points. Somebody stands there: the arc comes down on him. d: +1 right, -1 left, 0 = up
func arc(z, d: float, on_: Vector2) -> Vector2:
	if d == 0.0: return Vector2(0.0, L.up)
	var to = null; var bl: float = L.arc_far
	for y in w.puppets.list: var x: float = (y.p.x - z.p.x) * d; if y != z and y.up() and y.st not in ["come", "snared", "hurl"] and x > 0.6 and x < bl and absf(y.p.y - z.p.y) < 3.0: bl = x; to = y
	if to == null: return Vector2(on_.x * d, on_.y)
	var u: float = clampf(bl / 9.0, 0.34, 0.62); to.stare = u + 0.15; return Vector2((to.p.x - z.p.x) / u, (to.p.y + 0.2 - z.p.y) / u + 0.5 * L.g * u)
func _went_up(z) -> void: lifted = z; lift_t = 0.0; z.jug = 0; z.grabs = 0
## the blow does this to him (sim/puppets.gd asks). way: where the stick points at this moment, not where it pointed when he pressed
func react(z, k: String) -> void:
	var st: Vector2 = pl.stick if pl.stick.length() > 0.3 else meant; var s: float = signf(z.p.x - pl.p.x + 0.001 * pl.face); z.t = 0.0; z.lock = false; z.spin = s; w.director.done(z)
	match k:
		"upper":
			var d: float = signf(st.x) if absf(st.x) > 0.35 else 0.0; var v: Vector2 = arc(z, d, L.free if d == s else L.over)
			if d == 0.0: z.st = "air"; z.v = v; z.pose = "rise"; _went_up(z)
			else: w.puppets.throw_(z, v, "arc"); z.pose = "spin"; z.soft = true
		"tossed":
			if st.y > 0.6: z.st = "air"; z.v = Vector2(0.0, L.up); z.pose = "rise"; _went_up(z); return
			var d: float = signf(st.x) if absf(st.x) > 0.3 else s; w.puppets.throw_(z, arc(z, d, Vector2(19.0, 5.5)), "arc"); z.pose = "spin"; z.soft = false
		"turn": z.st = "air"; z.v = Vector2(0.0, L.turn - 1.2 * mini(z.jug, 4)); z.jug += 1; z.pose = "spin"; z.spin = -signf(pl.hit_dir.x + 0.001)
		"driven": w.puppets.throw_(z, pl.hit_dir * L.dive_v, "spike"); z.pose = "flat"
## who is up there because of him
func up_there(far: float):
	var best = null; var bl := far
	for z in w.puppets.list:
		if not light(z) or not z.up() or z.st not in ["air", "pulled"] or z.p.y - z.half.y - z.y < 0.7 and z.v.y <= 0.0: continue
		var l: float = z.p.distance_to(pl.p) - pl.mind.kept(z); if l < bl and not w.blocked(pl.p, z.p): bl = l; best = z
	return best
## JUMP: after him. Not a throw of the dice: the speed that brings him beside him, a little lower
func can_chase() -> bool: return on() and lifted != null and lift_t < L.chase_t and pl.a == null and pl.line == null and pl.wv.q == null and (pl.ground or pl.coyote > 0.0) and lifted.p.distance_to(pl.p) < L.chase_far
func chase() -> bool:
	if not can_chase(): return false
	var z = lifted; var s: float = signf(z.p.x - pl.p.x + 0.001 * pl.face); var v := Vector2.ZERO
	for k in 14:
		var u: float = 0.20 + 0.03 * k; var at: Vector2 = z.p + z.v * u + Vector2(-s * L.beside.x, -0.5 * L.g * u * u - L.beside.y); at.y = maxf(at.y, pl.p.y + 0.8); v = (at - pl.p) / u + Vector2(0, 0.5 * T.GRAV * u); if v.length() <= L.chase_v: break
	pl.v = v.limit_length(L.chase_v); pl.face = s; pl.ground = false; pl.coyote = 0.0; pl.jbuf = 0.0; pl.jumping = false; pl.rise_ok = false; after = 0.0; if pl.hit_t >= 0: pl._end()
	w.emit("chase", {"p": pl.p, "to": z.p}); return true
## THREAD, short: back to him
func recalls(z) -> bool: return on() and z.st == "air" and light(z)
func recall(z) -> void:
	var s: float = signf(z.p.x - pl.p.x) if absf(z.p.x - pl.p.x) > 0.4 else pl.face; z.z = 0.0; z.st = "pulled"; z.t = 0.0; z.pull_a = z.p; z.pull_b = pl.p + Vector2(s * L.back.x, L.back.y); z.pose = "spin"; z.v = Vector2.ZERO; pl.face = s; pl.dash_cd = 0.0; _went_up(z); w.emit("recall", {"p": z.p, "to": z.pull_b, "q": z})
## DASH: through him, if he is up there and the stick does not say otherwise
func through(st: Vector2):
	if not on() or pl.ground: return null
	var z = up_there(L.near); if z == null: return null
	var to: Vector2 = z.p - pl.p; if st.length() > 0.35 and to.length() > 0.5 and to.normalized().dot(st.normalized()) < 0.35: return null
	return z
## DOWN + HIT, short, beside him: over him first, then off his back
func over_him():
	if not on() or pl.ground: return null
	var z = up_there(2.4); if z == null or pl.p.y > z.p.y + 1.0: return null
	var u: float = K.A.bounce.f[0] * K.F; return ((z.p + z.v * u + Vector2(0, 1.45) - pl.p) / u).limit_length(22.0) if z.p.y - pl.p.y < 1.8 else null
## DOWN and forward: the foot, on the slant. Needs somebody or some height under him
func _dive(st: Vector2) -> Dictionary:
	if pl.ground or pl.a or pl.line or absf(st.x) < 0.42: return {}
	if pl.p.y - T.HY - w.floor_under(pl.p.x, pl.p.y) < L.low: return {}
	var way: Vector2 = Vector2(signf(st.x), -0.95).normalized(); var best = null; var bl: float = L.dive_far
	for z in w.puppets.list:
		if not z.up() or z.st in ["come", "snared"]: continue
		var d: Vector2 = z.p - pl.p; var l: float = d.length(); if l > bl or l > 0.7 and d.normalized().dot(way) < L.dive_cone or w.blocked(pl.p, z.p): continue
		l -= pl.mind.kept(z); if l < bl: bl = l; best = z
	return {"id": "dive", "who": best, "d": way if best == null or bl < 1.0 else (best.p - pl.p).normalized().lerp(way, 0.35).normalized(), "at": best.p if best else pl.p + way * 3.0}
## what the other three buttons do now
func says(k: String) -> String:
	if not on() or pl.wv.q or pl.a: return ""
	match k:
		"jump": return "CHASE" if can_chase() else ""
		"thread": return "PULL BACK" if pl.prey != null and lifted == pl.prey else ""
		"dash": return "THROUGH" if pl.dash_cd <= 0.0 and through(Vector2.ZERO) != null else ""
	return ""

# ------------------------------------------------------------------ the pause of a heavy one
func hold_on(k: String) -> void:
	if on() and L.hold.has(k): hold = maxf(hold, L.hold[k]); pl.safe = maxf(pl.safe, hold)
## he stands still, his thumbs do not. true = nothing else happens to him in this step
func holds(i: Dictionary, dt: float) -> bool:
	if hold <= 0.0: return false
	hold -= dt; if i.jump_p: pl.jbuf = T.BUFFER
	if i.thread_p: pl.tbuf = T.TBUF; pl.wish = true
	if not i.thread: pl.tbuf = 0.0; pl.wish = false
	if i.dash_p: pl.dbuf = 0.10; pl.hit_buf = 0.0
	if i.hit_p: pl.fresh = pl.alone > K.FRESH; pl.alone = 0.0; pl.held = 0.0; pl.hit_buf = 0.12; pressed_t = 0.0; if pl.fresh: pl.parry_t = K.PARRY
	if i.get("hit", false): pl.held += dt
	return true

# ------------------------------------------------------------------ on the way
func began(k: String) -> void:
	draw = 0.0; extra = 0.0; meant = pl.stick; missed = false; if k == "flykick": v0 = clampf(pl.v.length() * A.gain, A.v[0], A.v[1]); pl.jumping = false
	if k == "snip": pl.jumping = false
func steers() -> bool: return pl.id == "dive" and pl.hit_t < pl.up_live() and not pl.hit_done or drawing() or pl.id in ["flykick", "snip"] and pl.a == null and not pl.hit_done and (pl.id == "snip" or not pl.ground) and not missed and pl.hit_t < pl._up() + pl._d().f[1] * K.F
## the stone is still drawn: as long as HIT is held, but not for ever
func drawing() -> bool: return on() and pl.id == "meteor" and pl.hit_t < pl._up()
func draws(i: Dictionary, dt: float) -> void:
	if not drawing() or not i.get("hit", false) or draw >= L.draw or pl.hit_t < pl._up() - 0.03: return
	draw += dt; pl.power = clampf(draw / L.draw, 0.0, 1.0); pl.hit_t = pl._up() - 0.03; if draw >= L.draw: w.emit("wound", {"p": pl.p})
func fly(st: Vector2, dt: float) -> void:
	if pl.id == "meteor": pl.v = Vector2(pl.v.x * 0.94 + st.x * 0.12, maxf(pl.v.y - T.GRAV * dt, 0.0) * 0.96); return      # he hangs there while he draws
	if pl.id == "dive":
		if pl.hit_t < pl._up():
			var z = pl.who; var left: float = maxf(pl._up() - pl.hit_t, 0.03); if z == null or not pl.mind._there(z) or z.p.y - z.half.y - z.y < 0.7: pl.v = pl.v * 0.86; return
			var s: float = signf(pl.hit_dir.x); pl.v = ((z.p + z.v * left + Vector2(-s * L.above.x, L.above.y) - pl.p) / left).limit_length(24.0); pl.hit_dir = (z.p - pl.p).normalized().lerp(Vector2(s, -0.95).normalized(), 0.35).normalized() if pl.p.y > z.p.y else Vector2(s, -0.95).normalized(); return      # first he is over him
		var t = pl.who; if t != null and pl.mind._there(t) and (t.p - pl.p).dot(pl.hit_dir) > 0.0: var a_: float = clampf(pl.hit_dir.angle_to((t.p - pl.p).normalized()), -7.0 * dt, 7.0 * dt); pl.hit_dir = pl.hit_dir.rotated(a_)
		pl.v = pl.hit_dir * L.dive_v; return
	var z = pl.who; if absf(st.x) > 0.5 and st.x * pl.hit_dir.x < 0.0: missed = true; pl.v.x *= 0.35; pl._end(); return      # he takes it back
	if pl.id == "snip":
		if not pl.ground: pl.v.y = maxf(pl.v.y - T.GRAV * A.drop * dt, -9.0)
		if z and pl.mind._there(z): pl.v.x = move_toward(pl.v.x, signf(z.x - pl.p.x) * maxf(A.snip_v, absf(pl.v.x)), 90.0 * dt); if (z.x - pl.p.x) * pl.hit_dir.x < -0.4: missed = true
		return
	if pl.hit_t < pl._up(): pl.v.y -= T.GRAV * 0.4 * dt; return      # the knee comes up: the swing still carries him
	var d: Vector2 = pl.v.normalized(); var to: Vector2
	to = Vector2.ZERO; if z != null and pl.mind._there(z) and z.st != "snared": var t: Vector2 = z.p + Vector2(0, 0.25) - pl.p; to = t.normalized() if t.x * signf(pl.v.x) > -0.4 else Vector2.ZERO
	if to == Vector2.ZERO:      # nobody there, or past him: the swing is spent, he falls out of it with the foot still out
		pl.v.x = move_toward(pl.v.x, signf(pl.v.x) * 8.5, 40.0 * dt); pl.v.y = maxf(pl.v.y - T.GRAV * dt + st.y * 26.0 * dt, -T.MAX_FALL); return
	var turn: float = clampf(d.angle_to(to), -A.turn * dt, A.turn * dt) + st.y * signf(d.x) * A.steer * dt; d = d.rotated(turn); d.y = clampf(d.y, -0.95, 0.5); d = d.normalized(); pl.v = d * v0; pl.hit_dir = d; pl.face = signf(d.x) if absf(d.x) > 0.2 else pl.face
## right after the kick THREAD is the next ring, not the one who flies away
func ring_first() -> bool: return pl.aim != null and w.has("kick") and not pl.ground and (pl.id == "flykick" and pl.hit_done or pl.last_id == "flykick" and pl.last_t < 0.6)
## nothing of his is cut by somebody whose foot is meant for another
func passes() -> bool: return w.has("kick") and pl.hit_t >= 0 and pl.id in ["flykick", "hook"]
func hit(id: String, t: Dictionary) -> void:
	hold_on(id); if not on() or not pl.mind.is_pup(t.what): return
	match id:
		"dive": pl.v = Vector2(signf(pl.hit_dir.x) * L.off.x, L.off.y); pl.ground = false; pl.jumping = false; pl.hit_t = maxf(pl.hit_t, pl.up_live())
		"through": pl.face = signf(t.what.p.x - pl.p.x) if absf(t.what.p.x - pl.p.x) > 0.3 else -signf(pl.hit_dir.x)
		"toss": pl.v = Vector2(-pl.hit_dir.x * 2.0, pl.v.y)
## the foot or the stone comes to the floor and there was nobody: it costs him
func missed_it() -> void: pl.hit_t = pl.up_live() + 0.001; extra = L.miss if on() else 0.0
func landed(t: Dictionary, st: Vector2) -> void:
	kicked.append(t.what); pl.lifts = 0; pl.rise_ok = true; pl.dash_ok = true; pl.jumping = false; pl.safe = maxf(pl.safe, 0.25); var s: float = signf(pl.hit_dir.x) if absf(pl.hit_dir.x) > 0.1 else pl.face; var o: Vector2 = A.on if st.x * s > 0.4 else A.back if st.x * s < -0.4 else A.off; pl.v = Vector2(o.x * s, o.y); loose = 0.0 if o == A.on else 9.0
