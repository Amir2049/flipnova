extends RefCounted
# HE WHO SWINGS. All movement is worked out here, on a plane, in fixed steps of 1/120 s: no physics engine, so the same buttons always give the same flight.
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd")
var w: World
var p := Vector2.ZERO           # the middle of the body
var prev := Vector2.ZERO
var v := Vector2.ZERO
var face := 1.0
var ground := false
var ground_s: World.Solid = null
var coyote := 0.0
var jbuf := 0.0
var tbuf := 0.0
var jumping := false
var drop_t := 0.0
# dash
var dash_t := 0.0
var dash_cd := 0.0
var dash_ok := true
var dash_v := Vector2.ZERO
# thread
var a: World.Anchor = null
var wish := false; var stood := 0.0
var aim: World.Anchor = null    # the one THREAD would catch now
var length := 0.0
var want := 0.0
var taut := false
var zip_t := 0.0
var zip_d := Vector2.ZERO
# hit
var hit_t := -1.0               # -1 = not hitting
var hit_dir := Vector2.RIGHT
var hit_done := false
var hit_buf := 0.0
var lit := 0.0                  # he has come off a thread: only then his blade cuts armour. Lasts until a moment after he lands
var air_n := 0                  # hits since he last touched the floor
# health
var hearts := T.HEARTS
var safe := 0.0
var dead := false
var dead_t := 0.0
var stun := 0.0
var check := 0
var deaths := 0
var air_time := 0.0
var targets: Callable           # () -> Array of {p, r, what}: what can be hit now (the boss gives it)
var strike: Callable            # (what, dmg, dir, heavy) -> void

func spawn(at: Vector2) -> void:
	p = at + Vector2(0, T.HY); prev = p; v = Vector2.ZERO; a = null; hearts = T.HEARTS; dead = false; safe = 0.6; stun = 0.0; air_n = 0; hit_t = -1.0; dash_t = 0.0; zip_t = 0.0; face = 1.0; ground = true; dash_ok = true
func body() -> Rect2: return Rect2(p.x - T.HX, p.y - T.HY, T.HX * 2, T.HY * 2)
func speed() -> float: return v.length()

## i: {x, y, jump, jump_p, thread, thread_p, dash_p, hit_p}  (_p = pressed in this very step)
func tick(i: Dictionary, dt: float) -> void:
	prev = p
	if dead: dead_t += dt; return
	safe = maxf(0, safe - dt); stun = maxf(0, stun - dt); dash_cd = maxf(0, dash_cd - dt); drop_t = maxf(0, drop_t - dt)
	jbuf = T.BUFFER if i.jump_p else maxf(0, jbuf - dt); tbuf = T.TBUF if i.thread_p else maxf(0, tbuf - dt); hit_buf = 0.12 if i.hit_p else maxf(0, hit_buf - dt)
	lit = 1.0 if a else (maxf(0, lit - dt * (3.0 if ground else 0.0)))
	if i.thread_p: wish = true      # the button stays held: he catches as soon as there is something to catch
	if not i.thread: tbuf = 0.0; wish = false
	if ground: stood = p.y
	var st := Vector2(i.x, i.y); if st.length() > 1.0: st = st.normalized()
	if stun > 0.0: st = Vector2.ZERO
	if absf(st.x) > 0.25 and hit_t < 0: face = signf(st.x)
	coyote = T.COYOTE if ground else maxf(0, coyote - dt); air_time = 0.0 if ground else air_time + dt
	aim = _pick(st)
	if a == null and (tbuf > 0 or wish) and stun <= 0 and aim != null and dash_t <= 0: _catch(aim)
	if a and a.foe and not a.on: a = null; zip_t = 0
	if a and zip_t <= 0 and (not i.thread or not a.on): _let_go(false)
	if i.dash_p and stun <= 0: _dash(st)
	if hit_buf > 0 and hit_t < 0 and stun <= 0: _hit(st)
	if jbuf > 0 and stun <= 0:
		if a: _let_go(true); jbuf = 0
		elif coyote > 0:
			if ground and st.y < -0.6 and ground_s and ground_s.kind == "thin": drop_t = 0.22; ground = false; coyote = 0; jbuf = 0
			else: _jump()
	# --- where does he want to go
	if dash_t > 0:
		dash_t -= dt; v = dash_v
		if dash_t <= 0: v = dash_v * 0.62 if absf(dash_v.y) > 1 else Vector2(signf(dash_v.x) * maxf(T.RUN * 1.15, absf(dash_v.x) * 0.62), 0)
	elif zip_t > 0: _zip(dt)
	elif a: _swing(st, dt)
	else: _free(st, i.jump, dt)
	if v.length() > T.CAP + 5: v = v.normalized() * (T.CAP + 5)
	_move(v * dt)
	if a and zip_t <= 0: _hold()
	_strike(dt)
	for f in w.fires: if ground and p.x > f.x0 and p.x < f.x1 and absf(p.y - T.HY - f.y) < 0.5: hurt(Vector2(p.x - face, p.y), "fire")
	for g in w.solids: if g.kind == "gate" and g.on and speed() > 14.5 and g.r.grow(0.7).has_point(p): _smash(g)
	if p.y < w.kill_y: die("fall")

func _free(st: Vector2, held: bool, dt: float) -> void:
	var m := T.RUN; var x := v.x
	if absf(st.x) > 0.15:
		var goal := st.x * m if ground else signf(st.x) * m * maxf(absf(st.x), 0.6)
		if x * signf(goal) > absf(goal): x = move_toward(x, goal, (T.OVER_GROUND if ground else T.OVER_AIR) * dt)      # faster than he can run: keep it
		else: x = move_toward(x, goal, (T.ACC if ground else T.AIR_ACC) * dt)
	elif stun <= 0: x = move_toward(x, 0, (T.BRAKE if ground else T.AIR_BRAKE) * dt)
	v.x = x
	if jumping and not held and v.y > 0: v.y *= T.CUT; jumping = false
	if v.y <= 0: jumping = false
	if ground and v.y <= 0: v.y = -1.0; return
	var fast := st.y < -0.6
	v.y = maxf(v.y - T.GRAV * (T.FALL if v.y < 0 else 1.0) * (1.35 if fast else 1.0) * dt, -(T.FAST_FALL if fast else T.MAX_FALL))
func _jump() -> void: v.y = T.JUMP; jumping = true; ground = false; coyote = 0; jbuf = 0; w.emit("jump", {"p": p})
func _dash(st: Vector2) -> void:
	if a:
		zip_t = T.ZIP_T; w.emit("zip", {"p": p, "to": a.p}); dash_ok = true; return
	if dash_cd > 0 or not dash_ok: return
	var d := st if st.length() > 0.35 else Vector2(face, 0); d = d.normalized(); if absf(d.y) < 0.35: d = Vector2(signf(d.x), 0)
	if ground and d.y < 0: d = Vector2(face, 0)
	dash_v = d * maxf(T.DASH, minf(v.dot(d), T.CAP)); dash_t = T.DASH_T; dash_cd = T.DASH_REST + T.DASH_T; dash_ok = ground; ground = false; w.emit("dash", {"p": p, "d": d})

# ------------------------------------------------------------------ the thread
## the anchor he means: near, in front of him or where the stick points, with nothing between
func _pick(st: Vector2) -> World.Anchor:
	var best: World.Anchor = null; var bs := -INF; var dir := Vector2(face * 0.75, 0.66)
	if v.length() > 11: dir = (Vector2(signf(v.x) * 0.8, 0.6) + dir * 0.4).normalized()
	if st.length() > 0.4: dir = Vector2(st.x * 0.9, 0.55 + st.y * 0.6).normalized()
	var far := T.SAVE if not ground and v.y < -4.0 and p.y < stood - 0.6 else T.REACH      # falling below the last floor: the thread reaches further and saves him
	for q in w.anchors:
		if not q.on or q.cool > 0 or q == a: continue
		var d := q.p - p; var l := d.length()
		if l > far or l < 1.2 or (d.y < 1.0 and not q.boss and not q.foe): continue
		var s := d.normalized().dot(dir) * 1.5 - l / T.REACH * 0.55 + (0.08 if q == aim else 0.0) - (0.25 if q.boss else 0.0) - (0.2 if q.foe else 0.0)
		if s <= bs or s < -0.75 or w.blocked(p, q.p): continue
		bs = s; best = q
	return best
func _catch(q: World.Anchor) -> void:
	if q.foe: a = q; tbuf = 0; wish = false; jumping = false; dash_ok = true; length = p.distance_to(q.p); zip_t = T.FOE_T; ground = false; w.emit("grab", {"p": p, "a": q}); return      # the other runner: no swing, straight past him
	a = q; tbuf = 0; wish = false; zip_t = 0; jumping = false; dash_ok = true; length = maxf(p.distance_to(q.p), T.MIN_LEN); want = maxf(length * T.REEL, T.MIN_LEN)
	var fl := w.floor_under(q.p.x, p.y + 0.5); if fl > -90: want = minf(want, maxf(T.MIN_LEN, q.p.y - fl - T.HY - T.CLEAR))
	var n := (p - q.p).normalized(); var tg := Vector2(-n.y, n.x); var r := v - q.v; var k := r.dot(tg)
	if absf(k) > 1.0: v = q.v + tg * signf(k) * minf(T.CAP, lerpf(absf(k), r.length(), 0.75))      # what he fell with becomes what he swings with
	ground = false; w.emit("catch", {"p": p, "a": q})
func _swing(st: Vector2, dt: float) -> void:
	v.y -= T.SWING_G * dt; length = move_toward(length, want, T.REEL_SPEED * dt)
	if absf(st.y) > 0.6: want = clampf(want - signf(st.y) * 6.0 * dt, T.MIN_LEN, T.REACH)
	var n := (p - a.p).normalized(); var tg := Vector2(-n.y, n.x); if tg.x < 0: tg = -tg
	if absf(st.x) > 0.2 and n.y < 0.25: v += tg * st.x * T.PUMP * dt * (1.0 if signf(v.dot(tg)) == signf(st.x) or v.length() < 4 else 1.6)
	if (v - a.v).length() > T.CAP: v = a.v + (v - a.v).normalized() * T.CAP
func _hold() -> void:
	var d := p - a.p; var l := d.length(); taut = l > length - 0.02
	if l <= length: return
	var n := d / l; var to := a.p + n * length; _move(to - p); var o := (v - a.v).dot(n); if o > 0: v -= n * o
func _let_go(hop: bool) -> void:
	var q := a; a = null; q.cool = 0.22; taut = false; zip_t = 0; var n := (p - q.p).normalized(); var ang := absf(atan2(n.x, -n.y)); var out := signf(n.x) == signf(v.x)
	var gold := out and v.y > 1.5 and ang > T.GOLD_ANGLE and ang < 1.35 and v.length() > 8
	v = v * T.LET_GO; if gold: v += Vector2(signf(v.x) * 0.55, 0.85) * T.GOLD
	if hop: v.y = maxf(v.y + 4.0, 11.0)
	if v.length() > T.CAP: v = v.normalized() * T.CAP
	coyote = 0; w.emit("let_go", {"p": p, "gold": gold, "speed": v.length()})
## THREAD + DASH: the thread pulls him in and throws him past the anchor
func _zip(dt: float) -> void:
	zip_t -= dt; if a == null: zip_t = 0; return
	var d := a.p - p; if d.length() > 0.1: zip_d = d.normalized()
	v = zip_d * T.ZIP + a.v
	if d.length() < 1.5 or zip_t <= 0:
		var q := a; a = null; zip_t = 0; q.cool = 0.4; taut = false; v = zip_d * T.ZIP * 0.86; if v.y > 0: v.y = maxf(v.y, 9.0)
		if q.foe: q.cool = T.FOE_REST; v = Vector2(maxf(absf(v.x), T.FOE_V), maxf(v.y, 6.0)); w.emit("past", {"p": p})
		dash_ok = true; w.emit("sling", {"p": p, "speed": v.length()})

# ------------------------------------------------------------------ hitting
func _hit(st: Vector2) -> void:
	hit_buf = 0; hit_t = 0; hit_done = false; var d := Vector2(face, 0)
	if absf(st.y) > 0.6 and absf(st.y) > absf(st.x): d = Vector2(0, signf(st.y)); if ground and d.y < 0: d = Vector2(face, 0)
	var bl := T.H_REACH + 1.4      # he means what is near: a thumb on glass cannot aim
	for t in (targets.call() if targets.is_valid() else []):
		var q := _near(t.r); var l := q.distance_to(p)
		if l < bl: bl = l; d = (q - p).normalized() if l > 0.05 else (Vector2(0, -1) if not ground else d)
	hit_dir = d; if absf(d.x) > 0.3: face = signf(d.x)
	w.emit("swing", {"p": p, "d": d})
func _near(r: Rect2) -> Vector2: return Vector2(clampf(p.x, r.position.x, r.end.x), clampf(p.y, r.position.y, r.end.y))
func _strike(dt: float) -> void:
	if hit_t < 0: return
	hit_t += dt
	if not hit_done and hit_t > T.H_START and hit_t < T.H_START + T.H_ACT:
		for g in w.solids: if g.kind == "gate" and g.on and g.r.grow(T.H_REACH * 0.7).has_point(p): _smash(g)
		for t in (targets.call() if targets.is_valid() else []):
			var q := _near(t.r); if q.distance_to(p) > T.H_REACH: continue
			if q.distance_to(p) > 0.6 and (q - p).normalized().dot(hit_dir) < 0.35: continue
			hit_done = true; var sp := speed(); var k := 1.0 + T.AIR_K * mini(air_n, T.AIR_MAX); var dmg := (T.DMG + sp * T.DMG_V) * k
			if not ground: air_n += 1
			strike.call(t.what, dmg, hit_dir, sp > 15, q)
			dash_ok = true
			if a == null and t.what is String and not ground:
				if hit_dir.y < -0.25: v.y = T.POGO; v.x *= 0.9
				else: v.y = maxf(v.y, 7.5)
			break
	if hit_t > T.H_START + T.H_ACT + T.H_REST: hit_t = -1
func _smash(g: World.Solid) -> void: g.on = false; w.emit("smash", {"s": g, "p": p, "v": v})

# ------------------------------------------------------------------ hurt
func hurt(from: Vector2, why: String) -> bool:
	if safe > 0 or dead or dash_t > 0: return false
	hearts -= 1; safe = T.SAFE_T; air_n = 0; if a: a.cool = 0.3; a = null; zip_t = 0
	v = Vector2(signf(p.x - from.x) * 9.0 if absf(p.x - from.x) > 0.01 else -face * 9.0, 11.0); stun = 0.22; ground = false; hit_t = -1; dash_ok = true; w.emit("hurt", {"p": p, "why": why, "left": hearts})
	if hearts <= 0: die(why)
	return true
func die(why: String) -> void:
	if dead: return
	dead = true; dead_t = 0; deaths += 1; a = null; w.emit("die", {"p": p, "why": why})

# ------------------------------------------------------------------ boxes
func _move(d: Vector2) -> void:
	var n := ceili(maxf(absf(d.x), absf(d.y)) / 0.2); n = maxi(n, 1); var was := ground; ground = false
	for k in n: _step(d / n)
	if ground:
		if not was: w.emit("land", {"p": p, "speed": air_time})
		dash_ok = true; air_n = 0
func _step(d: Vector2) -> void:
	p.x += d.x
	for s in w.solids:
		if not s.on or s.kind == "thin": continue
		var b := body(); if not s.r.intersects(b): continue
		var up := s.r.end.y - b.position.y
		if up < 0.03 or b.end.y - s.r.position.y < 0.03: continue      # resting on it or brushing under it is not running into it (positions are 32 bit: 200 m out they are a hair off)
		if up > 0 and up < T.STEP and v.y <= 6.0 and not _full(Vector2(p.x, s.r.end.y + T.HY + 0.01)): p.y = s.r.end.y + T.HY + 0.001; continue      # the lip of a ledge
		if s.kind == "gate" and v.length() > 13.0: _smash(s); continue
		p.x = s.r.position.x - T.HX if s.r.get_center().x > p.x else s.r.end.x + T.HX
		if a: v = v * 0.4
		elif signf(v.x) == signf(s.r.get_center().x - p.x): v.x = 0
	p.y += d.y; var feet := p.y - T.HY
	for s in w.solids:
		if not s.on: continue
		var b := body()
		if s.kind == "thin":
			if drop_t > 0 or d.y > 0 or feet - d.y < s.r.end.y - 0.06 or not s.r.intersects(b): continue
			p.y = s.r.end.y + T.HY; v.y = minf(v.y, 0) if a == null else v.y; ground = a == null; ground_s = s; continue
		if not s.r.intersects(b): continue
		if s.r.get_center().y < p.y and d.y <= 0 or b.position.y > s.r.end.y - 0.3: p.y = s.r.end.y + T.HY; ground = a == null; ground_s = s; v.y = maxf(v.y, 0.0) if a else minf(v.y, 0.0)
		else:
			var l := b.end.x - s.r.position.x; var r := s.r.end.x - b.position.x
			if l < T.CORNER and not _full(Vector2(s.r.position.x - T.HX - 0.01, p.y)): p.x = s.r.position.x - T.HX - 0.01
			elif r < T.CORNER and not _full(Vector2(s.r.end.x + T.HX + 0.01, p.y)): p.x = s.r.end.x + T.HX + 0.01
			else: p.y = s.r.position.y - T.HY - 0.001; v.y = minf(v.y, 0); jumping = false
func _full(c: Vector2) -> bool:
	var b := Rect2(c.x - T.HX, c.y - T.HY, T.HX * 2, T.HY * 2)
	for s in w.solids: if s.on and s.kind != "thin" and s.r.intersects(b): return true
	return false
