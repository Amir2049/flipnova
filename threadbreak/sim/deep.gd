extends RefCounted
# THE THIRD SIDE (9.0): the same fight, seen from behind him. Render-free, fixed steps; owned by sim/duel.gd (`deep`). Design: docs/2026-12-29-third-side.md
#   His plane stays x/y, so a red line, the ring, the clash and the ball mean what they always meant. The depth is one number each: hz = how far SEVER is ahead, depth(c) = how far a cut still is, run = how much way has gone by.
#   "fly"  place 2: the stick moves him across, JUMP up, DASH rolls through anything, THREAD held pulls him into the next ring
#   "run"  place 3: along the blade of a giant, JUMP, aside, DASH; at its end a leap at his eye, HIT as the ring closes. Three eyes
const T := preload("res://sim/tune.gd")
const M := {"speed": 62.0, "fly": 16.5, "hx": 9.2, "hy": 5.4, "dash": 32.0, "dash_t": 0.26, "dash_cd": 0.34, "go": 125.0, "bar": 2.7, "hoop": 2.4, "every": [1.15, 1.3, 1.5], "lead": 1.25, "pull": 30.0, "boost": 40.0,
	"walk": 26.0, "side": 13.0, "wx": 5.0, "jump": 18.0, "g": 60.0, "leap": 1.30, "eye": [0.45, 0.34, 0.26], "late": 0.16, "back": 60.0, "hurl": 2.1, "tell": [1.25, 1.05, 0.88], "high": 8.5}
const AT := {2: Vector2(1000, 60), 3: Vector2(1400, 60)}; const LONG := [150.0, 175.0, 200.0]
## what stands on each blade: [where, what, x]. low = jump, v = a line where he is, post = go round, gap = between two
const WAY := [[[34, "low", 0], [52, "v", 0], [70, "post", 0.0], [90, "low", 0], [106, "v", 0], [122, "post", -3.0], [134, "low", 0]],
	[[30, "post", 2.6], [44, "low", 0], [60, "gap", -1.6], [78, "v", 0], [88, "low", 0], [104, "post", -2.2], [118, "x", 0], [134, "gap", 1.8], [152, "low", 0]],
	[[28, "x", 0], [42, "low", 0], [56, "v", 0], [66, "gap", 1.6], [82, "low", 0], [94, "post", 0.0], [106, "x", 0], [120, "low", 0], [132, "gap", -1.8], [148, "v", 0], [158, "low", 0], [172, "post", 1.5]]]
class Hoop:
	var p := Vector2.ZERO; var left := 1.0; var got := false
var s; var w; var on := false; var k := ""; var O := Vector2.ZERO; var hz := 34.0; var hv := 0.0; var from := 34.0; var run := 0.0; var speed := 62.0; var boost := 0.0; var rings: Array = []; var plan: Array = []; var hoop_t := 1.0; var hoops := 0; var time := 0.0
var st := "run"; var t := 0.0; var n := 0; var a := Vector2.ZERO; var jbuf := 0.0; var done := 0; var eyes := 0
func setup(duel) -> void: s = duel; w = duel.w
## `keep`: he fell on the blade of his second or third run and begins that one again, not all of them
func enter(place: int, keep := false) -> void:
	var was := n
	on = AT.has(place); k = {2: "fly", 3: "run"}.get(place, ""); O = AT.get(place, Vector2.ZERO); hz = 34.0; hv = 0.0; run = 0.0; boost = 0.0; rings.clear(); plan.clear(); hoop_t = 0.6; hoops = 0; st = "run"; t = 0.0; n = 0; eyes = 0; jbuf = 0.0; done = 0; speed = M.speed if k == "fly" else M.walk
	if k == "run": s.him.st = "giant"; s.him.p = face_(); n = was if keep else 0; eyes = n; s.him.hp -= n; hz = LONG[n]
func box() -> Rect2: return Rect2(O - Vector2(M.hx, M.hy), Vector2(M.hx, M.hy) * 2.0)
func face_() -> Vector2: return O + Vector2(0, M.high)
## how far away a cut still is, in metres
func depth(c) -> float: return (c.for_ - c.t) * M.speed * 0.75 if c.st == "tell" else -c.t * M.speed
func bar(p: Vector2, d: Vector2, for_: float):
	var c = s.cut(p, d, for_); c.wide = M.bar; c.k = "bar"; return c
func ring(p: Vector2, left: float) -> void: var h := Hoop.new(); h.p = p; h.left = left; rings.append(h)
func spot() -> Vector2: return O + Vector2(6.2 * sin(time * 1.1), 1.6 + 2.6 * sin(time * 1.7))

# ------------------------------------------------------------------ what goes on around him
func tick(dt: float, pl) -> void:
	time += dt; boost *= exp(-1.3 * dt); if k == "fly": _fly(dt, pl)
	else: _road(dt, pl)
## in a scene nobody can be hurt, but the way goes on
func glide(dt: float) -> void: time += dt; if k == "fly": run += M.speed * dt * (1.0 if s.act.get("k", "") != "paper" else 1.0 + 1.2 * s.act.t); if s.act.get("k", "") == "paper": hz = minf(hz + 70.0 * dt, 150.0)
func _fly(dt: float, pl) -> void:
	speed = M.speed + boost + (120.0 if s.f else 0.0); run += speed * dt; var h = s.him; hz += hv * dt; hv *= exp(-5.0 * dt)
	match h.st:
		"rush": hz = lerpf(from, 1.3, pow(clampf(h.t / s.M.rush[s.hard()], 0, 1), 3.0))
		"clash": hz = 0.0
		"away": hz = lerpf(from, 36.0, smoothstep(0.0, 1.0, clampf(h.t / 0.26, 0, 1)))
		"drift", "tell", "open", "broken": if not s.f: hz = lerpf(hz, {"drift": 34.0, "tell": 30.0, "broken": 11.0, "open": 17.0}[h.st], 1.0 - exp(-1.1 * dt))
	if h.st not in ["rush", "away"]: from = hz
	if not s.quiet and not pl.dead: hoop_t -= dt; if hoop_t <= 0.0: hoop_t = M.every[s.hard()]; ring(O + Vector2(6.0 * sin(time * 0.83 + 1.0), 0.4 + 3.2 * sin(time * 1.31)), M.lead)
	for q in rings.duplicate():
		q.left -= dt * speed / M.speed; if q.left > 0.0: continue
		if pl.p.distance_to(q.p) < M.hoop and not pl.dead: hoops += 1; boost = M.boost; s.fill("hoop"); w.emit("hoop", {"p": q.p, "n": hoops})
		else: hoops = 0
		rings.erase(q)

# ------------------------------------------------------------------ his buttons in the depth. True: player.gd does nothing else
func takes(pl, i: Dictionary, dt: float) -> bool:
	pl.safe = maxf(0.0, pl.safe - dt); pl.stun = maxf(0.0, pl.stun - dt); pl.dash_cd = maxf(0.0, pl.dash_cd - dt); pl.dash_t = maxf(0.0, pl.dash_t - dt); pl.held = 0.0; if pl.hit_t >= 0.0 and not s.f: pl.hit_t += dt; if pl.hit_t > pl._up() + 0.22: pl._end()
	if k == "run": return _run(pl, i, dt)
	if s.knot_t >= 0.0: s._wind(pl, i, dt); pl.p = pl.p.clamp(box().position, box().end); return true
	if s.f: _flash(pl, i, dt); return true
	if s.knot >= 100.0 and i.thread_p and pl.stun <= 0.0 and s.ball_t < 0.0 and s.him.st not in ["rush", "thrown", "broken"]: s._knot(pl); return true
	if s.want > 0.0 and s.since >= 0.20 and pl.stun <= 0.0:
		if not s.mark(pl).is_empty(): s._start(pl); return true
		s.want = 0.0; s.since = -s.M.whiff; s._pose(pl, "lash", Vector2(pl.face, 0.2)); w.emit("whiff", {"p": pl.p, "d": Vector2(pl.face, 0.2)})      # into the empty: half a second
	var dir := Vector2(i.x, i.y).limit_length(1.0); if i.jump: dir.y = maxf(dir.y, 0.9)
	if pl.stun > 0.0: dir = Vector2.ZERO
	var goal: Vector2 = dir * M.fly; if i.thread and s.knot < 100.0 and pl.stun <= 0.0: var q = next_hoop(); if q: goal = ((q.p - pl.p) * 5.0).limit_length(M.pull) + goal * 0.25
	if i.dash_p and pl.dash_cd <= 0.0 and pl.stun <= 0.0: _roll(pl, dir if dir.length() > 0.25 else Vector2(pl.face, 0))
	pl.v = pl.dash_v if pl.dash_t > 0.0 else pl.v.lerp(goal, 1.0 - exp(-(10.0 if pl.stun <= 0.0 else 2.0) * dt)); if absf(pl.v.x) > 1.0: pl.face = signf(pl.v.x)
	pl.ground = false; pl.p = (pl.p + pl.v * dt).clamp(box().position, box().end); return true
func _roll(pl, d: Vector2) -> void:
	pl.dash_v = d.normalized() * M.dash; pl.dash_t = M.dash_t; pl.dash_cd = M.dash_t + M.dash_cd; pl.safe = maxf(pl.safe, M.dash_t + 0.04); if absf(d.x) > 0.1: pl.face = signf(d.x)
	w.emit("roll", {"p": pl.p, "d": d.normalized()})
func next_hoop():
	var best = null; for q in rings: if q.left > 0.05 and (best == null or q.left < best.left): best = q
	return best
## he is open: into the depth to him, however far
func _flash(pl, i: Dictionary, dt: float) -> void:
	s.f_t += dt; if not s.f_red: pl.safe = maxf(pl.safe, 0.16)
	pl.hit_t = minf(pl.hit_t + dt, maxf(0.0, pl._up() - 0.01)); var left := maxf(0.0, hz - 1.0); var go: float = M.go * dt; var h = s.him
	if left > go and s.f_t < 0.9: hz -= go; var to: Vector2 = h.p - pl.p; pl.v = (to / maxf(0.02, left / M.go)).limit_length(60.0); pl.p += to * go / left; return
	pl.p = h.p; hz = 1.0; s._land(pl, i); if s.rain_t >= 0.0: return
	pl.v = Vector2((-1.0 if pl.p.x > O.x else 1.0) * 8.0, 5.0); if h.st == "open": h.v = Vector2(-pl.v.x * 0.6, 3.0); hv = 42.0

# ------------------------------------------------------------------ the giant
func _road(dt: float, pl) -> void:
	var h = s.him; h.st = "giant"; h.p = face_(); hz = LONG[n] - run + 6.0; if pl.dead: return
	t += dt
	match st:
		"run":
			speed = M.walk + boost + (18.0 if pl.dash_t > 0.0 else 0.0); run += speed * dt; var L: Array = WAY[n]; var warn: float = M.tell[s.hard()]
			while not s.quiet and done < L.size() and run >= L[done][0] - M.walk * warn: _put(L[done], pl, warn); done += 1
			if run >= LONG[n]: st = "leap"; t = 0.0; a = pl.p; s.lines.clear(); s._off(pl); w.emit("leap", {"p": face_(), "for": M.leap})
		"leap": if t > M.leap + M.late: _miss(pl)
		"hurl": if t >= M.hurl: st = "run"; t = 0.0; pl.ground = true; pl.safe = maxf(pl.safe, 0.8); w.emit("blade", {"p": pl.p, "n": n})
func _put(q: Array, pl, warn: float) -> void:
	match q[1]:
		"low": s.cut(O + Vector2(0, 0.7), Vector2(1, 0), warn)
		"v": s.cut(Vector2(pl.p.x, O.y + 2.0), Vector2(0, 1), warn)
		"x": for d in [Vector2(0.75, 1), Vector2(-0.75, 1)]: s.cut(Vector2(pl.p.x, O.y + 1.2), d, warn)
		"post": bar(O + Vector2(q[2], 2.0), Vector2(0, 1), warn)
		"gap": for x in [-1.0, 1.0]: bar(O + Vector2(clampf(q[2] + x * (M.bar + 1.7), -8.0, 8.0), 2.0), Vector2(0, 1), warn)
func ring_() -> float: return M.leap - t
func _run(pl, i: Dictionary, dt: float) -> bool:
	pl.face = 1.0; if st == "leap": var u := clampf(t / M.leap, 0, 1); var was: Vector2 = pl.p; pl.p = a.lerp(face_() - Vector2(0, 0.8), smoothstep(0.0, 1.0, u)) + Vector2(0, 3.0 * sin(u * PI)); pl.v = (pl.p - was) / dt; pl.ground = false; return true
	if st == "hurl": var u := clampf(t / M.hurl, 0, 1); pl.p = face_().lerp(O + Vector2(0, T.HY), smoothstep(0.0, 1.0, u)) + Vector2(0, 7.0 * sin(u * PI)); pl.v = Vector2(0, -8.0 if u > 0.4 else 8.0); pl.ground = u >= 1.0; pl.safe = maxf(pl.safe, 0.3); if t > 0.9: run = 0.0
	if st == "hurl": return true
	jbuf = 0.12 if i.jump_p or i.thread_p else maxf(0.0, jbuf - dt); var floor_: float = O.y + T.HY; var goal: float = i.x * M.side if pl.stun <= 0.0 else 0.0
	if i.dash_p and pl.dash_cd <= 0.0 and pl.stun <= 0.0: _roll(pl, Vector2(signf(i.x), 0) if absf(i.x) > 0.25 else Vector2(0.001, 0)); pl.dash_v = Vector2(i.x * 24.0, maxf(pl.v.y, 0.0))
	pl.v.x = pl.dash_v.x if pl.dash_t > 0.0 else lerpf(pl.v.x, goal, 1.0 - exp(-14.0 * dt)); if pl.ground and jbuf > 0.0 and pl.stun <= 0.0: jbuf = 0.0; pl.ground = false; pl.v.y = M.jump; w.emit("jump", {"p": pl.p, "power": 0.5})
	if not pl.ground: pl.v.y -= M.g * (0.75 if (i.jump or i.thread) and pl.v.y > 0.0 else 1.1) * dt
	else: pl.v.y = 0.0
	pl.p += pl.v * dt; pl.p.x = clampf(pl.p.x, O.x - M.wx, O.x + M.wx); if pl.p.y <= floor_ and pl.v.y <= 0.0: if not pl.ground: w.emit("land", {"p": pl.p, "speed": 0.3})
	if pl.p.y <= floor_ and pl.v.y <= 0.0: pl.p.y = floor_; pl.v.y = 0.0; pl.ground = true
	return true
func answer(pl, good: bool) -> void:
	if not good or ring_() > M.eye[s.hard()]: return
	eyes += 1; s.him.hp -= 1.0; s.chain += 1; s.chain_t = -1.5; s.best_chain = maxi(s.best_chain, s.chain); s._pose(pl, "break", Vector2(1, 0), pl_up(pl)); pl.p = face_(); w.emit("eye", {"p": face_(), "n": eyes, "d": Vector2(0.4, 1).normalized()}); pl.safe = 1.0
	if s.him.hp <= 0.0: st = "done"; s._turn(pl); return
	n += 1; st = "hurl"; t = 0.0; done = 0; run = LONG[n]      # the end of the next one: his face stays where it was hit
func pl_up(pl) -> float: pl.id = "break"; return pl._up()
func _miss(pl) -> void:
	st = "run"; t = 0.0; run = LONG[n] - M.back; while done > 0 and WAY[n][done - 1][0] - 4.0 > run: done -= 1
	pl.safe = 0.0; pl.hurt(face_(), "flick"); w.emit("flick", {"p": pl.p}); pl.v = Vector2(0, 4.0); if not pl.dead: pl.safe = 1.4
