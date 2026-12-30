extends RefCounted
# OUT OF THE SWING AND IN THE AIR (16.0). Render-free, a part of sim/player.gd (pl.air). Plan and numbers: docs/2026-12-31-kick-and-lane.md
#   FLYING KICK   let go of the thread and HIT before he lands: he flies on with what the swing gave him, foot first. The stick bends the way; back = he takes it back
#                 on him: left alone he springs up off him, stick on = through and on, THREAD = the next ring.  Past him: he comes down and is free at once
#   SNIP          the same, but one of his ropes is meant: stick up, or nobody else before it
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const A := {"fresh": 1.7, "slow": 7.5, "far": 17.5, "cone": 0.35, "v": [21.0, 27.0], "gain": 1.05, "turn": 4.6, "steer": 5.0, "off": Vector2(2.6, 12.5), "on": Vector2(9.6, 5.0), "back": Vector2(-6.0, 11.0), "drop": 0.55,
	"snip": 7.5, "snip_up": 20.0, "snip_v": 15.5, "push": [13.0, 0.45, 5.5]}
var pl; var w
var loose := 9.0; var kicked := []; var v0 := 0.0; var missed := false      # s since he let go of a thread; who has had his foot in this flight; how fast he came
func clear() -> void: loose = 9.0; kicked.clear(); v0 = 0.0; missed = false
func on() -> bool: return w.has("kick") and pl.wv.on()
func let_go() -> void: loose = 0.0; kicked.clear()
func tick(dt: float) -> void:
	loose += dt; if not pl.ground and not pl.line: return
	loose = 9.0; kicked.clear(); if pl.id == "flykick" and pl.hit_t > pl._up(): pl._end()      # the floor: it is over, his hands are free. The cut goes on: he runs through the rope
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
	if not on() or st.y < -0.6: return {}
	var g = guard(st); var r = rope(st); if g and r and st.y <= 0.5: var a: float = absf(g.p.x - pl.p.x) - pl.mind.kept(g); var b: float = absf(r.x - pl.p.x) - pl.mind.kept(r) + 1.5; if a <= b: r = null
	if r: return {"id": "snip", "who": r, "d": Vector2(signf(r.x - pl.p.x), 0.0), "at": Vector2(r.x, clampf(pl.p.y, r.y0 + 1.5, r.y0 + 20.0))}
	if g and st.y <= 0.6: return {"id": "flykick", "who": g, "d": (g.p - pl.p).normalized(), "at": g.p}
	return {}
func word(_id: String, _who) -> String: return ""

# ------------------------------------------------------------------ on the way
func began(k: String) -> void:
	missed = false; if k == "flykick": v0 = clampf(pl.v.length() * A.gain, A.v[0], A.v[1]); pl.jumping = false
	if k == "snip": pl.jumping = false
func steers() -> bool: return pl.id in ["flykick", "snip"] and pl.a == null and not pl.hit_done and (pl.id == "snip" or not pl.ground) and not missed and pl.hit_t < pl._up() + pl._d().f[1] * K.F
func fly(st: Vector2, dt: float) -> void:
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
func landed(t: Dictionary, st: Vector2) -> void:
	kicked.append(t.what); pl.lifts = 0; pl.rise_ok = true; pl.dash_ok = true; pl.jumping = false; pl.safe = maxf(pl.safe, 0.25); var s: float = signf(pl.hit_dir.x) if absf(pl.hit_dir.x) > 0.1 else pl.face; var o: Vector2 = A.on if st.x * s > 0.4 else A.back if st.x * s < -0.4 else A.off; pl.v = Vector2(o.x * s, o.y); loose = 0.0 if o == A.on else 9.0
