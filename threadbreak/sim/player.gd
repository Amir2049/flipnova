extends RefCounted
# HE WHO SWINGS. All movement is worked out here, on a plane, in fixed steps of 1/120 s: no physics engine, so the same buttons always give the same flight.
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd")
const K := preload("res://sim/attacks.gd"); const Ties := preload("res://sim/ties.gd"); const Weave := preload("res://sim/weave.gd"); const Climb := preload("res://sim/climb.gd"); const Mind := preload("res://sim/intent.gd"); const Air := preload("res://sim/air.gd")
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
var prey = null                 # whom THREAD would take now: before any ring
var aim: World.Anchor = null    # the one THREAD would catch now
var length := 0.0
var want := 0.0
var taut := false
var zip_t := 0.0
var zip_d := Vector2.ZERO
var aim_was: World.Anchor = null; var aim_t := 0.0      # the ring he could catch a moment ago
var stick := Vector2.ZERO; var quality_dir := Vector2.ZERO; var point := Vector2.ZERO      # point: the right stick
var ripe_best := 0.0; var ripe_t := 9.0; var land_t := 9.0
# standing on a tight thread
var line: Ties.Line = null; var line_u := 0.0; var line_v := 0.0
# what is saved up
var bank := 0.0; var bank_t := 0.0; var stole := false
# carried by an open wrist: its speed, s since it had that, which run of which ring has given him its strength already
var refunds := 0; var flown := []      # this flight: dashes given back, and for whom
var cyc := [null, 0.0, 9.0]      # the last cyclone: round what, which way, how long ago
var riding := false; var ride_v := Vector2.ZERO; var ride_t := 9.0; var gave := {}
var on_steal: Callable
# UNBOUND
var feats := []; var free_t := 0.0; var free_cd := 0.0; var free_dash := false; var boost := 0.0      # boost: how hard the next bounce throws him up
# hit: the blow that is running, as data (sim/attacks.gd)
var id := ""                    # "" = none
var hit_t := -1.0               # since it began, -1 = not hitting
var hit_dir := Vector2.RIGHT
var hit_done := false           # it has landed on the beast
var hit_buf := 0.0
var struck := {}                # what this one blow has touched already
var serial := 0                 # every blow has its own number
var last_id := ""; var last_t := 9.0; var last_hit := false      # the blow before: does the chain go on?
var held := 0.0                 # how long HIT has been down
var low_t := 0.0                # DOWN + HIT in the air, and not yet known which: let go = the bounce, held = the stone
var wind := -1.0                # winding up the heavy one, -1 = not
var power := 0.0                # how far it was wound up, 0..1
var rise_ok := true             # one rising blow until he touches the floor or a thread
var lifts := 0                  # blows in the air that held him up
var bounces := 0
var pull := 0.0                 # how far the last slingshot was drawn, 0..1
var fling := 0.0                # the slingshot still carries him
var fresh := true               # this blow was meant: the button had been left alone before it
var alone := 9.0                # s since HIT was pressed the last time
var parry_t := 0.0
var counter_t := 0.0
var dash_n := 9.0               # s since the dash began
var slipped := false
var dbuf := 0.0
var trap_cd := 0.0
var flow := 0                   # different blows, one after the other, without being hit
var flow_t := 0.0; var recent := []; var dull := 0      # the kinds of the last blows that landed; how much too often the last one came
var fams := []
var on_guard: Callable          # (why) -> void: the beast learns that its blow was met
# health
var hearts := T.HEARTS; var most := T.HEARTS      # most: CALM gives more, FIERCE less
var safe := 0.0
var dead := false
var dead_t := 0.0
var stun := 0.0
var check := 0
var deaths := 0
var air_time := 0.0
# fallen on the way in: the thread takes him back (sim/journey.gd says when and where to)
var lift_t := 0.0; var lift_a := Vector2.ZERO; var lift_b := Vector2.ZERO; var stood_on = null; var falls := 0; var gap := Vector2.INF; var gap_n := 0; var sad := {}      # sad: how often he died in which place
var targets: Callable           # () -> Array of {p, r, what}: what can be hit now (the boss gives it)
var cl := Climb.new(); var jump_down := false      # walls, pincushions, the scarf (sim/climb.gd); is JUMP held
var wv := Weave.new()           # what his thread does with somebody at its other end, and the reel (4.0)
var mind := Mind.new(); var air := Air.new(); var who = null; var meant_ := false      # 16.0: what HIT means now (sim/intent.gd); what he does out of a swing and in the air (sim/air.gd); whom the running blow is for, and whether it was chosen there
var strike: Callable            # (what, blow, dir, at) -> void; blow = {id, dmg, stg, heavy, power}

func spawn(at: Vector2) -> void:
	mind.pl = self; mind.w = w; mind.clear(); air.pl = self; air.w = w; air.clear(); who = null; dbuf = 0.0; jbuf = 0.0; tbuf = 0.0; wish = false; cl.pl = self; cl.clear(); wv.pl = self; wv.w = w; wv.clear(); p = at + Vector2(0, T.HY); prev = p; v = Vector2.ZERO; flung = 0.0; a = null; hearts = most; dead = false; safe = 0.6; stun = 0.0; lift_t = 0.0; stood_on = null; _calm(); last_t = 9.0; fling = 0.0; trap_cd = 0.0; bank = 0.0; stole = false; feats.clear(); free_cd = 0.0; boost = 0.0; line = null; dash_cd = 0.0; dash_t = 0.0; zip_t = 0.0; face = 1.0; ground = true; dash_ok = true
func body() -> Rect2: return Rect2(p.x - T.HX, p.y - T.HY, T.HX * 2, T.HY * 2)
func speed() -> float: return v.length()

## i: {x, y, jump, jump_p, thread, thread_p, dash_p, hit_p}  (_p = pressed in this very step)
func tick(i: Dictionary, dt: float) -> void:
	prev = p; w.me = self
	if dead: dead_t += dt; return
	if air.holds(i, dt): return
	if lift_t > 0: _lift(dt); return
	if w.sky and w.sky.takes(self, i, dt): return
	if w.props and w.props.takes(self, i, dt): return
	if ground and ground_s and ground_s.on and ground_s.d != Vector2.ZERO: p += ground_s.d      # what he stands on takes him along
	safe = maxf(0, safe - dt); stun = maxf(0, stun - dt); dash_cd = maxf(0, dash_cd - dt); drop_t = maxf(0, drop_t - dt)
	jbuf = T.BUFFER if i.jump_p else maxf(0, jbuf - dt); tbuf = T.TBUF if i.thread_p else maxf(0, tbuf - dt); dbuf = 0.10 if i.dash_p else maxf(0, dbuf - dt); _hands(i, dt)
	if ground and id != "bounce" or a or line: rise_ok = true; lifts = 0; bounces = 0; free_dash = true
	cyc[2] += dt; if ground and land_t > 0.05: refunds = 0; flown.clear()
	if i.thread_p: wish = true      # the button stays held: he catches as soon as there is something to catch
	if not i.thread: tbuf = 0.0; wish = false
	high = p.y if ground and id != "bounce" or a != null or line != null else maxf(high, p.y)      # from how high he falls
	if ground: stood = p.y; stood_on = ground_s if ground_s != null and (ground_s.kind in ["solid", "car"] and ground_s.pad == 0 or w.j and ground_s in w.j.nests) else stood_on
	var st := Vector2(i.x, i.y); if st.length() > 1.0: st = st.normalized()
	if stun > 0.0: st = Vector2.ZERO
	jump_down = i.jump; st = cl.tick(st, dt); stick = st; point = Vector2(i.get("aim_x", 0.0), i.get("aim_y", 0.0)); land_t = land_t + dt if ground else 0.0
	if i.get("trap_p", false) or i.thread_p and ground and st.y < -0.75: if _tie_here(): tbuf = 0.0; wish = false
	if absf(st.x) > 0.25 and hit_t < 0: face = signf(st.x)
	coyote = w.coyote if ground or line else maxf(0, coyote - dt); air_time = 0.0 if ground else air_time + dt
	aim = _pick(st); if wv.on(): prey = wv.meant(st); if tbuf > 0 and stun <= 0 and dash_t <= 0 and not _locked() and prey and wv.snare(st): tbuf = 0.0; wish = false; if hit_t >= 0: _end()
	wv.tick(i, st, dt); if aim: aim_was = aim; aim_t = T.EYE
	else: aim_t = maxf(0, aim_t - dt)
	var get_ := aim if aim else aim_was if aim_t > 0 and aim_was.on and aim_was.cool <= 0 and not aim_was.tie and not w.blocked(p, aim_was.p) else null
	if wv.q: wind = -1.0; low_t = 0.0; held = 0.0; hit_buf = 0.0; dbuf = 0.0; jbuf = 0.0; tbuf = 0.0; wish = false; get_ = null
	if a == null and (tbuf > 0 and stun > 0 or (tbuf > 0 or wish and line == null) and stun <= 0) and get_ != null and dash_t <= 0 and not _locked():
		if stun > 0: stun = 0; w.emit("escape", {"p": p})      # hurt and thrown: a thread caught now saves him
		_catch(get_)
	if a and a.foe and not a.on: a = null; zip_t = 0
	_watch(dt)
	if a and not a.on: _lost()
	if a and zip_t <= 0 and not i.thread: _let_go(false)
	if dbuf > 0 and stun <= 0 and not _locked() and _dash(st): dbuf = 0
	air.tick(dt); mind.look(st, dt); if hit_buf > 0 and stun <= 0: _hit(st)
	_low(i, st); _wind(i, st, dt)
	if jbuf > 0 and stun <= 0 and not _locked():
		if a:
			if st.y < -0.75 and not a.foe and w.ties.carry == null and _may_tie(): var q := a; _let_go(false); w.ties.take(q)      # DOWN: he drops off and leaves it tied there
			else: _let_go(true)
			jbuf = 0
		elif line: _spring()
		elif coyote > 0:
			if ground and st.y < -0.6 and ground_s and ground_s.kind == "thin": drop_t = 0.22; ground = false; coyote = 0; jbuf = 0
			elif not air.chase(): _jump()
		elif cl.kick(): jbuf = 0
	# --- where does he want to go
	if dash_t > 0:
		dash_t -= dt; v = dash_v
		if dash_t <= 0: v = dash_v * 0.62 if absf(dash_v.y) > 1 else Vector2(signf(dash_v.x) * maxf(T.RUN * 1.15, absf(dash_v.x) * 0.62), 0)
	elif zip_t > 0: _zip(dt)
	elif wv.rope.falls(st) or wv.rope.pulled(): pass
	elif air.steers(): air.fly(st, dt)
	elif wv.falls(): v = Vector2(st.x * 5.0, -wv.W.meteor_v)
	elif id in ["sling", "break", "drive"] and not hit_done and hit_t < _up() + _d().f[1] * K.F and not (ground and id != "drive"): pass      # the stone flies straight
	elif a: _swing(st, dt)
	elif line: pass
	elif cl.holds(): cl.hold(st, dt)
	else: _free(st, i.jump, dt); cl.sail(i, dt)
	if v.length() > T.CAP + 5 and flung <= 0.0: v = v.normalized() * (T.CAP + 5)
	if line and dash_t <= 0 and zip_t <= 0: _slide(st, dt)
	else:
		_move(v * dt)
		if a and zip_t <= 0: _hold()
		else: _board()
	if ground and wv.falls(): wv.landed()
	wv.rope.landed(); wv.rope.meets()
	_strike(dt)
	for f in w.fires: if ground and p.x > f.x0 and p.x < f.x1 and absf(p.y - T.HY - f.y) < 0.5: hurt(Vector2(p.x - face, p.y), "fire")
	for g in w.solids: if g.kind == "gate" and g.on and speed() > 14.5 and g.r.grow(0.7).has_point(p): _smash(g)
	if w.j and a == null and not ground and v.y < 0 and not cl.holds() and w.j.lost(p, stood_on) and _held_back(): return
	if p.y < w.low(p.x): die("fall")
## the thread has him: no heart, no way back to the last lamp, only the moment it takes
func _held_back() -> bool:
	if gap.distance_to(Vector2(p.x, 0)) < 9.0: gap_n += 1
	else: gap = Vector2(p.x, 0); gap_n = 1
	var to: Vector2 = w.j.put(stood_on, p.x, gap_n >= w.j.CARRY); if to == Vector2.INF: return false
	var over: bool = gap_n >= w.j.CARRY; if over: gap_n = 0
	falls += 1; lift_to(to, over); return true
func lift_to(to: Vector2, over: bool) -> void:
	flung = 0.0; wv.drop(); wv.sewn.clear(); low_t = 0.0; safe = maxf(safe, 1.0); lift_t = w.j.LIFT_T; lift_a = p; lift_b = to + Vector2(0, T.HY + 0.02); _calm(); tbuf = 0; jbuf = 0; wish = false; dash_t = 0; zip_t = 0; line = null; a = World.Anchor.new(); a.id = -1; a.p = lift_b + Vector2(0, 6.5); taut = true; w.emit("held", {"p": p, "a": a, "over": over})
func _lift(dt: float) -> void:
	wv._mate(dt); lift_t -= dt; var u := smoothstep(0.0, 1.0, 1.0 - lift_t / w.j.LIFT_T); var top := maxf(lift_a.y, lift_b.y) + 3.4; var m := Vector2((lift_a.x + lift_b.x) / 2, top)
	p = lift_a.lerp(m, u).lerp(m.lerp(lift_b, u), u); v = (p - prev) / dt; if absf(lift_b.x - lift_a.x) > 0.5: face = signf(lift_b.x - lift_a.x)
	if lift_t <= 0: lift_t = 0; p = lift_b; v = Vector2.ZERO; a = null; taut = false; safe = 1.0; ground = true; dash_ok = true; face = 1.0; w.emit("land", {"p": p, "speed": 0.3})

## flung: a rope that goes up takes him along. He comes down at `to`, `high` metres over the higher end; a ring, a dash or the thumb the other way ends it
func throw_to(to: Vector2, high: float) -> void:
	if a or line: a = null; line = null
	_end(); zip_t = 0.0; dash_t = 0.0; fling = 0.0; jumping = false; coyote = 0.0; jbuf = 0.0; tbuf = 0.0; wish = false; ground = false; dash_ok = true; stun = 0.0; var top := maxf(p.y, to.y + T.HY) + high; var vy := sqrt(2.0 * T.GRAV * (top - p.y)); var u := vy / T.GRAV + _fall_t(top - to.y - T.HY)
	v = Vector2(clampf((to.x - p.x) / u, -T.CAP, T.CAP), vy); flung = u + 0.3; safe = maxf(safe, u + 0.25); flung_d = signf(v.x); face = flung_d; last_t = 9.0
static func _fall_t(h: float) -> float: var g := T.GRAV * T.FALL; var full := T.MAX_FALL * T.MAX_FALL / 2.0 / g; return sqrt(2.0 * h / g) if h < full else T.MAX_FALL / g + (h - full) / T.MAX_FALL
var tossed := false; var flung := 0.0; var flung_d := 1.0      # s left; which way
func _free(st: Vector2, held: bool, dt: float) -> void:
	flung = maxf(0.0, flung - dt) if not ground and (tossed or st.x * flung_d >= -0.3 and v.x * flung_d > 0.5) else 0.0; tossed = tossed and flung > 0.0; if flung > 0.0: v.y = maxf(v.y - T.GRAV * (T.FALL if v.y < 0 else 1.0) * dt, -T.MAX_FALL); return
	var m := (T.RUN if not cl.open() else cl.N.glide) * _slow() * (wv.W.slow if wv.q else 1.0); var wind_ := 0.0 if ground else w.air; var x := v.x - wind_      # on the back of the whale the air goes with it
	if absf(st.x) > 0.15:
		var goal := st.x * m if ground else signf(st.x) * m * maxf(absf(st.x), 0.6)
		if x * signf(goal) > absf(goal): x = move_toward(x, goal, (0.0 if ground and land_t < T.GLIDE else T.OVER_GROUND if ground else T.OVER_AIR) * dt)      # faster than he can run: keep it
		else: x = move_toward(x, goal, (T.ACC if ground else T.AIR_ACC) * dt)
	elif stun <= 0: x = move_toward(x, 0, (T.BRAKE if ground else T.AIR_BRAKE) * dt)
	v.x = x + wind_
	if jumping and not held and v.y > 0: v.y *= T.CUT; jumping = false
	if v.y <= 0: jumping = false
	if ground and v.y <= 0: v.y = -1.0; return
	var fast := st.y < -0.6
	v.y = maxf(v.y - T.GRAV * (T.FALL if v.y < 0 else 1.0) * (1.35 if fast else 1.0) * dt, -(T.FAST_FALL if fast else T.MAX_FALL)); if wv.q and id != "driver": v.y = maxf(v.y, wv.W.float)
func _spare() -> bool:
	if free_t <= 0 or not free_dash: return false
	free_dash = false; return true
func _jump() -> void:
	v.y = T.JUMP; if ground and ground_s and ground_s.on and ground_s.d != Vector2.ZERO: var with: Vector2 = ground_s.d / T.DT; v += Vector2(clampf(with.x, -6, 6) if w.sky == null else 0.0, clampf(with.y, 0, 4))      # what he stood on gives him its speed
	jumping = true; ground = false; coyote = 0; jbuf = 0; w.emit("jump", {"p": p})
func _dash(st: Vector2) -> bool:
	if a:
		if zip_t <= 0: zip_t = T.ZIP_T; pull = _drawn(); w.emit("zip", {"p": p, "to": a.p})
		return true
	if dash_cd > 0: return false
	if not dash_ok: if ground or not _spare() and not spend(K.DASH_COST): return false
	line = null; var cut = air.through(st)
	var d := st if st.length() > 0.35 else Vector2(face, 0); d = d.normalized(); if absf(d.y) < 0.35: d = Vector2(signf(d.x), 0)
	if ground and d.y < 0: d = Vector2(face, 0)
	if cut: d = (cut.p + cut.v * 0.05 - p).normalized() if cut.p.distance_to(p) > 0.3 else d
	flung = 0.0; dash_v = d * maxf(T.DASH, minf(v.dot(d), T.CAP)) + Vector2(w.air if not ground else 0.0, 0); dash_t = T.DASH_T; dash_cd = T.DASH_REST + T.DASH_T; dash_ok = ground; ground = false; dash_n = 0.0; slipped = false; if hit_t >= 0: _end()
	w.emit("dash", {"p": p, "d": d}); if cut: _begin("through", d); who = cut; meant_ = true
	return true

# ------------------------------------------------------------------ the thread
## the anchor he means: near, in front of him or where the stick points, with nothing between
func _pick(st: Vector2) -> World.Anchor:
	var best: World.Anchor = null; var bs := -INF; var dir := _meant(st)
	for q in w.anchors:
		var s := score(q, dir)
		if s <= bs or s < -0.75 or w.blocked(p, q.p): continue
		bs = s; best = q
	return best
func _meant(st: Vector2) -> Vector2:
	var dir := Vector2(face * 0.75, 0.66)
	if v.length() > 11: dir = (Vector2(signf(v.x) * 0.8, 0.6) + dir * 0.4).normalized()
	if st.length() > 0.4: dir = Vector2(st.x * 0.9, 0.55 + st.y * 0.6).normalized()
	if point.length() > 0.4: dir = point.normalized()
	return dir
## how well an anchor fits what he means: 1.5 = right there where he points, under -0.75 = not at all
func score(q: World.Anchor, dir: Vector2) -> float:
	return parts_of(q, dir).sum
## the same, with every reason by itself: --debug writes them beside the rings
func parts_of(q: World.Anchor, dir: Vector2) -> Dictionary:
	var no := {"sum": -INF}; if not q.on or q.cool > 0 or q == a: return no
	var end = w.ties.carry; if q == end or q.tie and end == null: return no
	var far := T.SAVE if not ground and v.y < -4.0 and p.y < stood - 0.6 else T.REACH + (K.FREE_REACH if free_t > 0 else 0.0)      # falling below the last floor: the thread reaches further and saves him
	var d := q.p - p; var l := d.length()
	if l > far or l < 1.2 or (d.y < 1.0 and not q.boss and not q.foe and not q.tie): return no
	var o := {"way": (d + q.v * T.AHEAD).normalized().dot(dir) * 1.5, "far": -l / T.REACH * 0.55, "kept": 0.14 if q == aim else 0.0, "kind": -0.2 if q.foe else 0.0}
	if end: o.kind += (0.2 if q.tie or q.boss else 0.0) - (0.6 if w.ties.why_not(q) != "" else 0.0)      # with an end in his hand: what it can be tied to
	else: o.kind += T.W_WANT if q.wrist else -0.25 if q.boss else 0.0
	o.sum = o.way + o.far + o.kept + o.kind; return o      # what is open now is meant before what always hangs there
func _catch(q: World.Anchor) -> void:
	if w.ties.carry and w.ties.carry != q: w.ties.tie(q); if q.tie: tbuf = 0; wish = false; return      # weights, plates, winches: tied, and he goes on
	flung = 0.0; tossed = false; line = null; ripe_t = 9.0; ripe_best = 0.0; stole = false
	if q.foe: a = q; tbuf = 0; wish = false; jumping = false; dash_ok = true; length = p.distance_to(q.p); zip_t = T.FOE_T; ground = false; w.emit("grab", {"p": p, "a": q}); return      # the other runner: no swing, straight past him
	if q.boss or q.kind == "relay": _refund("r%d" % q.id)
	else: dash_ok = true
	a = q; tbuf = 0; wish = false; zip_t = 0; jumping = false; length = maxf(p.distance_to(q.p), T.MIN_LEN); want = maxf(length * T.REEL, T.MIN_LEN)
	var fl := w.floor_under(q.p.x, p.y + 0.5); if fl > -90: want = minf(want, maxf(T.MIN_LEN, q.p.y - fl - T.HY - T.CLEAR))
	var n := (p - q.p).normalized(); var tg := Vector2(-n.y, n.x); var r := v - q.v; var k := r.dot(tg)
	if absf(k) > 1.0: v = q.v + tg * signf(k) * minf(T.CAP, lerpf(absf(k), r.length(), 0.75))      # what he fell with becomes what he swings with
	riding = q.wrist; ride_t = 9.0; ground = false; w.emit("catch", {"p": p, "a": q})
	if riding: want = T.W_LEN; v = q.v + (v - q.v).limit_length(T.W_SWING); w.emit("wrist", {"p": q.p, "a": q, "first": gave.get(q.id, -1) != q.run}); return
	if q.boss and on_steal.is_valid() and p.distance_to(q.p) < K.STEAL and on_steal.call(): stole = true; save_up(K.STEAL_BANK, "steal"); feat("steal"); w.emit("steal", {"p": q.p})
func _swing(st: Vector2, dt: float) -> void:
	v.y -= T.SWING_G * dt; wv.rope.reach(dt); if wv.rope.swoop == null: length = move_toward(length, want, (T.W_REEL if riding else T.REEL_SPEED) * dt)
	if riding:      # it carries him: the stick is for where he will leave it (way_out)
		if a.v.length() > T.W_STILL: ride_v = a.v; ride_t = 0.0
		else: ride_t += dt
		if a.boss and on_steal.is_valid() and on_steal.call(): save_up(K.STEAL_BANK, "steal"); feat("steal"); w.emit("steal", {"p": a.p})
		v = a.v + (v - a.v) * (1.0 - T.W_CALM * dt); v = a.v + (v - a.v).limit_length(T.W_SWING if ride_t <= 0 else T.W_STOP); return
	if absf(st.y) > 0.6: want = clampf(want - signf(st.y) * 6.0 * dt, T.MIN_LEN, T.REACH)
	var n := (p - a.p).normalized(); var tg := Vector2(-n.y, n.x); if tg.x < 0: tg = -tg
	if absf(st.x) > 0.2 and n.y < 0.25: v += tg * st.x * T.PUMP * dt * (1.0 if signf(v.dot(tg)) == signf(st.x) or v.length() < 4 else 1.6)
	if (v - a.v).length() > T.CAP: v = a.v + (v - a.v).normalized() * T.CAP
func _hold() -> void:
	var d := p - a.p; var l := d.length(); taut = l > length - 0.02
	if l <= length: return
	var n := d / l; var to := a.p + n * length; _move(to - p); var o := (v - a.v).dot(n); if o > 0: v -= n * o
## what he hung on is gone: he keeps the speed he has, nothing is added, nothing taken
func _lost() -> void:
	var q := a; a = null; taut = false; zip_t = 0; stole = false; v = v.limit_length(T.CAP); w.emit("lost_ring", {"p": p, "a": q})
func _let_go(hop: bool) -> void:
	if riding and ride_t <= T.W_KEEP and zip_t <= 0:
		var h := a; var first: bool = gave.get(h.id, -1) != h.run; v = way_out(Vector2(stick.x, 1.0) if hop and stick.y > -0.6 else stick).limit_length(T.CAP); gave[h.id] = h.run; a = null; h.cool = 0.3; taut = false; coyote = 0; jumping = false
		if first: safe = maxf(safe, 0.30); if stick.length() < 0.35 and not hop: save_up(K.STEAL_BANK, "steal")
		w.emit("let_go", {"p": p, "gold": first, "tier": 2 if first else 0, "speed": v.length(), "way": v}); return
	var q := a; a = null; q.cool = 0.22; taut = false; zip_t = 0; 
	var good := maxf(_ripe(q), ripe_best if ripe_t <= T.LATE else 0.0); var k := 0 if stole else T.tier(good)
	air.let_go(); v = v * T.GAIN[k]; if k >= 2 and v.angle_to(Vector2(0, 1)) * signf(v.x) > 0.6: v = v.rotated(T.LIFTS * signf(v.x))
	if stole: _thrown()
	elif hop: v.y = maxf(v.y + 4.0, 11.0)
	if v.length() > T.CAP: v = v.normalized() * T.CAP
	if k > 0: save_up(T.SAVED[k], "let_go"); if k == 3: feat("release")
	coyote = 0; w.emit("let_go", {"p": p, "gold": k >= 2, "tier": k, "speed": v.length()})
## how good a moment this is to let go: 0..1
func ripe() -> float: return _ripe(a) if a and zip_t <= 0 else 0.0
func _ripe(q: World.Anchor) -> float:
	var n := p - q.p; var to := v - q.v; if n.length() < 0.5 or n.x * to.x <= 0 or to.y < 0.5 or to.length() < 7.0: return 0.0
	var way := quality_dir if quality_dir != Vector2.ZERO else stick
	return 0.62 * clampf(1.0 - absf(absf(atan2(n.x, -n.y)) - T.BEST) / T.WIDE, 0, 1) + 0.28 * clampf((to.length() - 9.0) / 8.0, 0, 1) + (0.10 if way.x * to.x >= 0 else 0.0)
func _watch(dt: float) -> void:
	ripe_t += dt; var r := ripe(); if r >= ripe_best or ripe_t > T.LATE: ripe_best = r; ripe_t = 0.0
## where he goes if he lets go of what carries him now: up = over it, on, back, down = off it; the stick left alone = the speed he has. Its speed is given once in each run
func way_out(st: Vector2) -> Vector2:
	if a == null or not riding or ride_t > T.W_KEEP or st.length() < 0.35 or gave.get(a.id, -1) == a.run: return v
	if st.y < -0.6 and absf(st.x) < 0.5: return Vector2(v.x * 0.3, minf(v.y, -6.0))
	return Vector2(st.x, maxf(st.y, 0.0) + 0.55).normalized() * minf(T.W_OUT[0] + T.W_OUT[1] * ride_v.length(), T.W_OUT[2])
## its charge is his: the stick says where to, and with the stick left alone it is saved
func _thrown() -> void:
	stole = false; safe = maxf(safe, 0.30); dash_ok = true
	if stick.length() < 0.35: save_up(K.STEAL_BANK, "steal"); v = Vector2(v.x * 0.4, 13.0)
	else: v = Vector2(stick.x, maxf(stick.y, 0.0) + 0.55).normalized() * K.STEAL_V
## what he saves up, and what takes it
func save_up(k: float, why: String) -> void:
	if not w.has("bank"): return
	bank = minf(100.0, bank + k); bank_t = K.KEEP; w.emit("bank", {"n": k, "why": why})
func spend(k: float) -> bool:
	if bank < k: return false
	bank -= k; w.emit("spend", {"n": k, "p": p}); return true
func _drawn() -> float:
	var k := clampf((p.distance_to(a.p) - K.PULL[0]) / (K.PULL[1] - K.PULL[0]), 0, 1)
	return 0.9 if k < 0.6 and targets_on() and spend(K.PULL_COST) else k      # a short thread, but something saved up

# ------------------------------------------------------------------ a thread between two things
func _may_tie() -> bool: return w.has("ties") and (w.j == null or p.x > 118.0)      # on the way in he has enough to learn
## DOWN + THREAD on the floor (or the button for it anywhere)
func _tie_here() -> bool:
	var t = w.ties
	if a: if not _may_tie() or t.carry: return false
	if a: var q := a; _let_go(false); t.take(q); return true
	if not ground:
		if t.carry == null or aim == null: return false
		t.tie(aim); return true
	if t.carry and t.carry.kind != "peg":      # the other end into the floor
		if trap_cd > 0 or stun > 0: return false
		trap_cd = K.TRAP_REST; t.tie(t.peg(p.x + face * 0.6, p.y - T.HY + 0.1)); return true
	if not _trap(): return false
	if _may_tie(): t.take(t.peg(w.trap.x, w.trap.y + 0.1))
	return true
## he falls on a tight thread: it holds him
func _board() -> void:
	if not w.has("rail") or a or ground or line or dash_t > 0 or drop_t > 0 or v.y > -0.5 or id in ["bounce", "sling"]: return
	var f0 := prev.y - T.HY; var f1 := p.y - T.HY
	for l in w.ties.lines:
		if not l.tight or l.at >= 0: continue
		var d: Vector2 = l.b.p - l.a.p; if absf(d.y) > absf(d.x) * Ties.STEEP or absf(d.x) < 1.0: continue
		var u0: float = l.u_at(prev.x); var u1: float = l.u_at(p.x); if u1 < 0.02 or u1 > 0.98 or f0 < l.a.p.y + d.y * u0 - 0.02 or f1 > l.a.p.y + d.y * u1: continue
		var e := d.normalized(); var k := v.dot(e); line = l; line_u = u1; line_v = clampf(signf(k) * lerpf(absf(k), v.length(), 0.6) if absf(k) > 1.0 else k, -Ties.SLIDE, Ties.SLIDE); jumping = false; dash_ok = true; w.emit("board", {"p": p, "speed": v.length()}); return
func _slide(st: Vector2, dt: float) -> void:
	var l := line; if l not in w.ties.lines: _off(); _move(v * dt); return
	var d: Vector2 = l.b.p - l.a.p; var e := d.normalized(); line_v -= T.SWING_G * e.y * dt
	var s := signf(st.x) * signf(e.x) if absf(st.x) > 0.2 else 0.0
	if s != 0.0: line_v += s * Ties.PUSH * dt * float(line_v * s < Ties.PACE)
	elif absf(e.y) < 0.12: line_v = move_toward(line_v, 0, 5.0 * dt)
	if st.y < -0.6: l.draw = minf(1.0, l.draw + dt / Ties.DRAW); line_v = move_toward(line_v, 0, 48.0 * dt)      # drawn like a bow: he digs his heels in, on a slope too
	else: l.draw = move_toward(l.draw, 0.0, 5.0 * dt)
	line_v = clampf(line_v, -Ties.SLIDE, Ties.SLIDE); line_u += line_v * dt / d.length(); v = e * line_v
	if line_u <= 0.0 or line_u >= 1.0: _off(); _move(v * dt); return
	l.at = line_u; var to: Vector2 = l.a.p + d * line_u + Vector2(0, T.HY - (0.08 + Ties.SAG * l.draw) * sqrt(4.0 * line_u * (1.0 - line_u))); var way := to - p; _move(way)
	if ground: _off(); return
	if p.distance_to(to) > 0.2: _off(); v = Vector2(-v.x * 0.2, 0.0)      # a wall
	ground = false
func _off() -> void:
	if line: line.at = -1.0; w.emit("off", {"p": p})
	line = null
## JUMP on the thread: the further it is drawn, the higher
func _spring() -> void:
	var k := line.draw; var s := Ties.stage(k); v = line_v * (line.b.p - line.a.p).normalized(); v.y = maxf(v.y, 0.0) * 0.5 + T.JUMP + Ties.BOW * k; v = v.limit_length(T.CAP); line.draw = 0.0; line.over = 0.0; _off()
	jumping = k < 0.3; coyote = 0; jbuf = 0; drop_t = 0.12; dash_ok = true; if s >= 2: save_up(12, "bow"); feat("bow"); fling = K.FLING; pull = k
	w.emit("spring", {"p": p, "draw": k, "stage": s})
## THREAD + DASH: the thread pulls him in and throws him past the anchor
func _zip(dt: float) -> void:
	zip_t -= dt; if a == null: zip_t = 0; return
	var d := a.p - p; if d.length() > 0.1: zip_d = d.normalized()
	v = zip_d * T.ZIP + a.v
	if d.length() < 1.5 or zip_t <= 0:
		var q := a; a = null; zip_t = 0; q.cool = 0.4; taut = false; v = zip_d * T.ZIP * 0.86; if v.y > 0: v.y = maxf(v.y, 9.0)
		if q.foe: q.cool = T.FOE_REST; v = Vector2(maxf(absf(v.x), T.FOE_V), maxf(v.y, 6.0)); w.emit("past", {"p": p})
		if not q.foe and targets_on() and free_t <= 0: q.cool = K.SLACK
		fling = K.FLING; w.emit("sling", {"p": p, "speed": v.length()})

# ------------------------------------------------------------------ hitting
func _hands(i: Dictionary, dt: float) -> void:
	free_cd = maxf(0, free_cd - dt); if free_t > 0: free_t -= dt; if free_t <= 0 or not targets_on(): _bind("time")
	bank_t = maxf(0, bank_t - dt); if bank_t <= 0 and free_t <= 0: bank = maxf(0, bank - K.LEAK * dt)
	parry_t = maxf(0, parry_t - dt); counter_t = maxf(0, counter_t - dt); fling = maxf(0, fling - dt) if not ground else 0.0; trap_cd = maxf(0, trap_cd - dt); dash_n += dt; last_t += dt
	flow_t = maxf(0, flow_t - dt); if flow_t <= 0 and flow > 0: flow -= 1; flow_t = 0.6
	if i.hit_p:
		fresh = alone > K.FRESH; if fresh and stun <= 0: parry_t = K.PARRY
		alone = 0.0; held = 0.0; hit_buf = 0.12; air.pressed_t = 0.0
	else: alone += dt; hit_buf = maxf(0, hit_buf - dt) if hit_t < 0 else hit_buf      # pressed while a blow still runs: it waits for the end of it, once
	held = held + dt if i.get("hit", false) else 0.0; air.draws(i, dt)
	if air.on() and hit_buf > 0 and (air.pressed_t > air.L.forget or i.dash_p or i.jump_p and not ground): hit_buf = 0.0      # too long ago, or he thought better of it
	if i.get("heavy_p", false) and wv.q == null and _may("heavy") and stun <= 0: _begin("heavy", _aim(Vector2.ZERO, 4.0)); power = 0.0
## the longer strings of 4.0: where the king is, and against SEVER
func _strings() -> bool: return wv.on() or w.sky != null and w.sky.duel
func _d() -> Dictionary: return K.A[id]
func _up() -> float: return (_d().f[0] * (1.0 - 0.6 * power) if id in K.WOUND else float(_d().f[0])) * K.F
func _whole() -> float: return _up() + (_d().f[1] + _d().f[2]) * K.F + air.extra
## a heavy blow that missed holds him until it is over; one that landed lets go a little later
func _locked() -> bool:
	if hit_t < 0 or not _d().has("lock"): return false
	return hit_t < _up() + _d().late * K.F if hit_done else true
## may the next blow begin? The same one again only when the arm is back; another kind sooner, if this one landed: that is where being inventive is faster than hammering
func _may(k := "") -> bool:
	if hit_t < 0: return true
	if _locked(): return false
	return hit_t > _whole() or hit_done and k != id and hit_t > _up() + K.INTO
func up_live() -> float: return _up() + _d().f[1] * K.F
func _slow() -> float: return 0.4 if wind >= 0 and ground else _d().keep if hit_t >= 0 and ground else 1.0
func _end() -> void:
	if hit_t >= 0: last_id = id; last_hit = hit_done; last_t = 0.0
	id = ""; hit_t = -1.0
func _calm() -> void:
	id = ""; hit_t = -1.0; hit_buf = 0; wind = -1; held = 0; power = 0; flow = 0; flow_t = 0; dull = 0; recent.clear(); fams.clear(); if free_t > 0: free_t = 0; free_cd = K.FREE_REST
	parry_t = 0; counter_t = 0; rise_ok = true; lifts = 0; bounces = 0
## HIT held: the thread is wound round his arm; let go = the heavy one
func _wind(i: Dictionary, st: Vector2, dt: float) -> void:
	if stun > 0: wind = -1; return
	if wind < 0:
		if held > K.HOLD and _may("heavy"): _end(); wind = 0.0; w.emit("wind", {"p": p})
		return
	var was := wind; wind += dt; if was < K.FULL and wind >= K.FULL: w.emit("wound", {"p": p})
	if i.get("hit", false): return
	var full := clampf(wind / K.FULL, 0, 1); wind = -1; var to := _through() if full >= 1.0 and free_t > 0 else Vector2.ZERO
	if to != Vector2.ZERO: _begin("break", to); return
	var k := "heavy" if not wv.on() or a or line else "meteor" if st.y < -0.6 and not ground else "world" if st.y > 0.6 else "yoyo"
	_begin(k, _aim(st if k != "world" else Vector2.ZERO, 4.4 if k == "heavy" else K.A.yoyo.reach)); power = full
func _hit(st: Vector2) -> void:
	if wind >= 0: hit_buf = 0; return
	if dash_t > 0 and not wv.sewn.is_empty(): hit_buf = 0.12; return      # first he comes out on the other side
	var o: Dictionary = mind.now; var k: String = o.id; if k == "": return
	if k == "bounce" and wv.on() and held > 0.0 and _may(k): low_t = 0.001; if not _under(): hit_buf = 0; return      # DOWN + HIT with nobody under him: the stone or the bounce, that is known when the button is let go
	if _may(k): hit_buf = 0; _begin(k, o.d); who = o.who; meant_ = true; if k == "hook": wv.rope.mark = o.who
## what HIT is now, to whom, and its word. The only place that decides it (sim/intent.gd keeps the answer, the signs read it)
func choose(st: Vector2) -> Dictionary:
	var k := "air"; var d := _aim(st, T.H_REACH + 1.4); var was := id if hit_t >= 0 else last_id; var ok := hit_done if hit_t >= 0 else last_hit and last_t < K.GRACE; var z = aim_who; var at = null
	if w.props and w.props.inside: return {"id": "", "d": d, "who": null, "at": p, "say": ""}
	if wv.q or wv.rope.ball: return {"id": "", "d": d, "who": null, "at": p, "say": ""}      # with somebody on his thread sim/weave.gd has the word
	if counter_t > 0:
		k = "counter"; d = _aim(Vector2.ZERO, 6.5); z = aim_who; if air.on() and air.light(z): k = "toss"
	elif wv.driver(): k = "driver"; d = Vector2(0, -1); z = null
	elif wv.ripe() and a == null: k = "draw"; d = Vector2(wv.side(), 0); z = null
	elif a and a.boss: k = "grapple"; z = null
	elif fling > 0: k = "sling"; d = _aim(Vector2.ZERO, K.STONE); z = aim_who; d = v.normalized() if d == Vector2(face, 0) else d
	elif a and st.y < -0.6 and wv.rope.room(): k = "bungee"; d = Vector2(0, -1); z = null
	elif a or line:
		k = "swingkick" if wv.ahead() else "cyclone" if _round(st) else "orbit"; if k == "swingkick" and a: var q = wv.rope.prey(); if q: z = q; at = q.p
	else:
		var h = air.up_there(K.A.air.reach) if not ground and air.on() and st.y > -0.45 else null      # the one who is up there with him comes before everybody on the floor
		if h and (st.length() < 0.5 or (h.p - p).normalized().dot(st) > -0.3): d = (h.p - p).normalized(); z = h; at = h.p; aim_l = 0.0
		else: h = null
		var o: Dictionary = air.pick(st)
		if not o.is_empty(): k = o.id; d = o.d; z = o.who; at = o.at
		elif not ground and (st.y < -0.6 or h == null and st.length() < 0.3 and d.y < -0.8): k = "bounce"; d = Vector2(st.x, -1.0).normalized() if absf(st.x) > 0.35 else Vector2(0, -1)
		elif st.y > 0.4 and st.y > absf(st.x) * 0.65 and air.to_lift(st) != null: k = "upper"; z = air.to_lift(st); at = z.p; d = Vector2(signf(z.p.x - p.x), 0.5).normalized()
		elif st.y > 0.6 and (ground or rise_ok): k = "rise"; d = Vector2(face * 0.45, 1.0).normalized()
		elif ground and wv.on() and st.y < -0.6: k = "trip"; d = Vector2(d.x if absf(d.x) > 0.3 else face, 0).normalized()
		elif ground:
			k = "lash"; if ok and K.A.has(was): k = K.A[was].next if K.A[was].has("next") else K.NEXT.get(was, "lash") if _strings() and was == "cross" else "lash"
			if k == "lash" and wv.kick_at(st): k = "drive"
		elif ok and _strings() and was in ["air", "heel"]: k = K.NEXT[was]
		if k in ["air", "heel", "axe"]: var far_ = wv.rope.far_one(st); if far_: k = "hook"; z = far_; d = (far_.p - p).normalized(); at = far_.p
	if at == null and z != null: at = aim_at; if aim_l > K.A[k].reach + (Mind.EDGE if ground else 0.3) and not k in ["counter", "sling", "toss"]: z = null      # too far for this one: nobody is meant
	return {"id": k, "d": d, "who": z, "at": at if at != null else p, "say": mind.word(k, z) if z != null and not (k in ["sling", "cyclone", "orbit"]) else ""}
## is there somebody a bounce would reach now?
func _under() -> bool: return _all().any(func(t): var e := _near(t.r); return t.get("part", "") != "rope" and e.y < p.y and e.distance_to(p) < K.A.bounce.reach + 0.8 and (e - p).normalized().y < -0.75)
func _low(i: Dictionary, st: Vector2) -> void:
	if low_t <= 0: return
	if ground or a or line or stun > 0 or wind >= 0: low_t = 0.0; return
	if not i.get("hit", false): low_t = 0.0; if id != "bounce": _begin("bounce", Vector2(st.x, -1.0).normalized() if absf(st.x) > 0.35 else Vector2(0, -1)); return
	if held > K.HOLD and st.y < -0.4 and _may("heavy"): low_t = 0.0; held = -9.0; _begin("meteor", Vector2(0, -1)); power = 0.0
func _begin(k: String, d: Vector2) -> void:
	who = null; meant_ = false; if hit_t >= 0: _end()
	if line and k in ["bounce", "rise", "sling", "counter"]: _off()
	id = k; hit_t = 0.0; hit_done = false; struck = {}; serial += 1; hit_dir = d; power = 0.0; if absf(d.x) > 0.3: face = signf(d.x)
	wv.began(k); air.began(k); if wv.on() and ground and (K.GO.has(k) or K.A[k].has("go")) and wv.gap(3.6, face) > 1.2 and wv.gap(3.6, face) < 3.6: v.x = face * maxf(absf(v.x), K.GO.get(k, K.A[k].get("go", 0.0)))      # he steps in
	match k:
		"counter", "toss": counter_t = 0; if absf(d.x) > 0.2 and a == null: v.x = d.x * 15.0
		"rise": v.y = 14.0 if ground else maxf(v.y, 11.5); rise_ok = false; ground = false; coyote = 0; jumping = false
		"bounce" when air.over_him() != null: v = air.over_him(); jumping = false; hit_dir = Vector2(0, -1)
		"bounce": v.y = minf(v.y, -15.0); if absf(d.x) > 0.3: v.x = signf(d.x) * maxf(absf(v.x), 13.0)
		"grapple": zip_t = T.ZIP_T; w.emit("zip", {"p": p, "to": a.p})
		"sling": fling = 0; v = d * maxf(v.length(), T.ZIP); jumping = false      # he is the stone: straight at it
		"drive": v = d * wv.W.drive_v; ground = false; jumping = false
		"driver": v = Vector2(v.x * 0.2, 5.0); jumping = false; ground = false
		"meteor": v = Vector2(v.x * 0.3, 7.0); jumping = false; ground = false
		"heel", "yoyo", "world": if a == null and not ground: v.y = maxf(v.y, 3.0); jumping = false
		"axe": v.y = maxf(v.y, 6.0); jumping = false
		"break": a = null; zip_t = 0; v = d * K.BREAK_V; ground = false; jumping = false; safe = maxf(safe, 0.45)
	if k == "cyclone": cyc = [a, _spin(), 0.0]
	w.emit("swing", {"p": p, "d": d, "id": k, "n": serial})
func _spin() -> float: return signf((p - a.p).cross(v - a.v)) if a else 0.0
## fast on a taut thread, and the stick goes the way he flies: THREAD CYCLONE. Once in a pass
func _round(st: Vector2) -> bool:
	if a == null or not taut or st.length() < 0.4 or (v - a.v).length() < K.CYC.v or v.normalized().dot(st.normalized()) < K.CYC.way: return false
	return not (cyc[0] == a and cyc[1] == _spin() and cyc[2] < K.CYC.again)
## does the arc in front of him reach this? Along the orbit he really flies
func _swept(r: Rect2) -> bool:
	if a == null: return _near(r).distance_to(p) < 1.6
	var c := r.get_center(); var o := p - a.p; var l := o.length(); var q := c - a.p; if absf(q.length() - l) > K.CYC.wide + minf(r.size.x, r.size.y) * 0.5: return false
	var u := o.angle_to(q) * _spin() * l; var h := maxf(r.size.x, r.size.y) * 0.5; return u > -K.CYC.behind - h * 0.4 and u < K.CYC.ahead + h * 0.4
## the dash comes back: once for each of them in one flight, and only so often
func _refund(key: String) -> void:
	if dash_ok or key in flown or refunds >= K.BACKS: return
	flown.append(key); refunds += 1; dash_ok = true; w.emit("refund", {"p": p, "n": refunds})
## where he means: the stick, or what is near (a thumb on glass cannot aim)
func _all() -> Array: return (targets.call() if targets.is_valid() else []) + w.puppets.targets() + (w.stage.targets() if w.stage else []) + w.stays.targets() + (w.sky.targets() if w.sky else []) + (w.props.targets() if w.props else [])
var aim_who = null; var aim_at := Vector2.ZERO; var aim_l := INF      # whom _aim found, where he is nearest, how far
func _aim(st: Vector2, far: float) -> Vector2:
	aim_who = null; aim_l = INF; var d := Vector2(face, 0); if absf(st.y) > 0.6 and absf(st.y) > absf(st.x): return Vector2(0, signf(st.y)) if not ground or st.y > 0 else d
	var bl := far
	for t in _all():
		var q := _near(t.r); var real := q.distance_to(p); var l: float = real - mind.kept(t.what) + (0.6 if t.get("part", "") == "stay" else 0.0); if l >= bl or t.get("part", "") == "rope" and real > 1.6: continue
		var to := (q - p).normalized() if real > 0.05 else (Vector2(0, -1) if not ground else d); if absf(st.x) > 0.5 and to.x * st.x < -0.5: continue      # he points the other way: he means it
		bl = l; d = to; aim_who = t.what if t.has("foe") else null; aim_at = q; aim_l = real
	return d
func _near(r: Rect2) -> Vector2: return Vector2(clampf(p.x, r.position.x, r.end.x), clampf(p.y, r.position.y, r.end.y))
func _strike(dt: float) -> void:
	if hit_t < 0: return
	var o := _d(); if id == "grapple" and zip_t > 0 and hit_t >= _up() - 0.01 and not hit_done and a and a.p.distance_to(p) > 2.2: return      # the thread pulls him in first
	hit_t += dt; var up := _up(); if o.reach <= 0.0:
		if id == "draw" and hit_t > up and not wv.sewn.is_empty(): wv.pull()
		if hit_t > _whole(): _end()
		return
	var c := p; var reach: float = o.reach; var reel := id in ["yoyo", "world"]; if reel: c = wv.spool(); reach = 1.05; wv.again()
	if hit_t > up and hit_t < up + o.f[1] * K.F:
		for g in w.solids: if g.kind == "gate" and g.on and g.r.grow(T.H_REACH * 0.7).has_point(p): _smash(g)
		for t in _all():
			var main: bool = t.what is String; var key = "beast" if main else t.what; if struck.has(key) or mind.spares(id, t): continue
			var q := _near(t.r) if not reel else Vector2(clampf(c.x, t.r.position.x, t.r.end.x), clampf(c.y, t.r.position.y, t.r.end.y)); var l := q.distance_to(c); if id == "cyclone" and not _swept(t.r) or id == "rise" and t.get("part", "") == "rope": continue
			if id != "cyclone" and (l > reach + (K.FREE_ARM if free_t > 0 and id in ["orbit", "air"] else 0.0) or l > 0.6 and (q - p).normalized().dot(hit_dir) < o.cone): continue
			if l > 0.3 and w.blocked(p, q): continue
			struck[key] = true; _land(t, q, o, main)
			if hit_t < 0: return      # the beast threw him off in the same moment
		for t in w.ties.things:      # iron on a chain, a plate on the floor
			if t.rise or struck.has(t): continue
			var q := _near(t.rect()) if not reel else Vector2(clampf(c.x, t.rect().position.x, t.rect().end.x), clampf(c.y, t.rect().position.y, t.rect().end.y)); var l := q.distance_to(c); if l > reach or l > 0.6 and (q - p).normalized().dot(hit_dir) < o.cone or l > 0.3 and w.blocked(p, q): continue
			struck[t] = true; dash_ok = true; w.ties.struck(t, hit_dir, o.dmg * (1.0 + K.SPEED * v.length() / T.CAP), o.has("heavy") or id == "rise"); _feed("iron")
	elif hit_t >= up + o.f[1] * K.F and struck.is_empty(): struck["air"] = true; w.ties.cut(p + hit_dir * 1.1, 1.3)
	if hit_t > _whole(): _end()
## the blow lands: how strong, and what it does to him
func _land(t: Dictionary, q: Vector2, o: Dictionary, main: bool) -> void:
	var n := (q - p).normalized() if q.distance_to(p) > 0.05 else hit_dir; var rel: Vector2 = v - t.get("v", Vector2.ZERO); var to := rel.dot(n)
	var eff := 0.0 if to < -2.0 else maxf(to, rel.length() * K.SIDE); var k := 1.0 + K.SPEED * clampf(eff / T.CAP, 0, 1)      # speed is strength, but not speed away from it
	var kin: String = K.KIN.get(id, id); if main and (kin == id or recent.is_empty() or recent[-1] != kin): recent.append(kin); if recent.size() > K.MEMORY + 1: recent.pop_front()
	dull = maxi(0, recent.count(kin) - 1 - K.FREE) if main else 0; var worn := 1.0 - K.DULL * dull; k *= worn; if id == "sling": worn *= lerpf(K.LIMP, 1.0, pull); k *= lerpf(K.LIMP, 1.0, pull)
	k *= 1.0 + K.FLOW * flow; var dmg: float = o.dmg * k * lerpf(1.0, K.FULL_DMG, power); var stg: float = o.stg * lerpf(1.0, K.FULL_STG, power) * worn
	var more := 1.0; if main and (o.has("heavy") or id == "grapple") and bank >= 20: var u := minf(bank, K.SPEND); spend(u); more += K.SPENT * u / K.SPEND      # what he saved goes into it
	if id == "break": power = 1.0; more = 1.0 + K.BREAK_BANK * bank / 100.0; if bank > 0: spend(bank)
	var foe: bool = t.has("foe"); var hard: bool = o.has("heavy") or id in ["yoyo", "world"] and power >= 1.0; var o2 := {"react": o.get("react", K.REACT.get(id, "push")) if wv.on() else "", "id": id, "dmg": dmg * more, "stg": stg * more, "most": o.dmg * K.FULL_DMG * K.MOST * more if id != "break" else K.BREAK_MOST, "heavy": hard, "power": power, "dive": high - p.y, "fresh": fresh, "fast": eff > 15.0, "stop": o.stop * K.F}
	if foe and id == "swingkick" and t.part in ["body", "rope"] and wv.rope.takes(t.what): _feed("ball"); _end(); wv.rope.take(t.what); return
	if foe and t.part == "stay": hit_done = true; _feed(o.fam); w.stays.cut(t.what, q.y, id); return
	if foe and t.part == "prop": hit_done = true; _feed("prop"); dash_ok = true; w.props.struck(t.what, o2, hit_dir, q); if id == "bounce": v.y = T.POGO
	if foe and t.part == "prop": return
	if foe and w.sky: w.sky.struck(t.what, o2, hit_dir, q, t.part)
	elif foe:
		(w.stage if t.part == "drum" else w.puppets).struck(t.what, o2, -hit_dir if id == "yoyo" and wv.back else hit_dir, q, t.part)
		if w.puppets.blocked:      # its shield holds
			w.puppets.blocked = false; if not id in ["yoyo", "world"]: v.x = -signf(hit_dir.x) * 6.0
			return
	else: strike.call(t.what, o2, hit_dir, q)
	if not main and not foe: if fresh: _feed("bolt"); feat("bolt")
	if not main and not foe: return
	if hit_t < 0: return
	hit_done = true; _refund("b" + t.what.right(1) if main else "p%d" % t.what.get_instance_id()); free_dash = true; high = p.y; _feed(o.fam)
	match id:
		"bounce": v.y = T.POGO * maxf(0.6, 1.0 - 0.12 * bounces); v.x *= 0.9; bounces += 1; if boost > 0: v.y = boost; boost = 0; bounces = 0
		"sling": v = Vector2(-signf(v.x) * 5.0, 14.0); dash_t = 0; if pull > 0.6: feat("sling")
		"break": v = Vector2(hit_dir.x * 14.0, 13.0); _bind("break")
		"grapple": var h := a; a = null; zip_t = 0; if h: h.cool = 1.2
		"cross": if ground: v.x = -face * 3.0
		"counter": feat("counter"); if a == null: v = Vector2(-hit_dir.x * 3.0, maxf(v.y, 9.0)); ground = false
		"heavy": if not ground and a == null: v.y = maxf(v.y, 6.0)
		"drive": v = Vector2(face * 5.0, 9.0) if foe else Vector2(-face * 4.0, 11.0); dash_t = 0
		"heel": if a == null: v.y = maxf(v.y, K.LIFT[mini(lifts, 3)]); lifts += 1
		"axe": v.y = maxf(v.y, 7.0)
		"yoyo", "world": if not ground and a == null: v.y = maxf(v.y, 0.6 * K.LIFT[mini(lifts, 3)]); lifts += 1
		"swingkick": if a: v *= 1.06
		"upper": v.x = 0.0
		"flykick": if foe: air.landed(t, stick)
		"meteor": if not foe and hit_t < up_live():      # nobody small stops a stone, his hand does
			v = Vector2(v.x * 0.4, 13.0); _end()
		"rise": if foe and t.part == "body" and t.what is Object and "kind" in t.what and t.what.kind == "shield": v.y = maxf(v.y, K.HEAVY_UP)      # it is too heavy to go up: he does
		"air": if a == null: v.y = maxf(v.y, K.LIFT[mini(lifts, 3)]); lifts += 1
	if foe: air.hit(id, t)
	if id == "grapple": v = Vector2(v.x * 0.35, 13.5)
	if v.y > 2.0: ground = false
## something that takes skill, and every kind counts once: with enough of them he is UNBOUND
func feat(k: String) -> void:
	if free_t > 0 or k in feats or not w.has("unbound") or not targets_on(): return
	feats.append(k); w.emit("feat", {"k": k, "n": feats.size(), "p": p}); if feats.size() < K.FEATS: return
	if free_cd > 0: feats.pop_back(); return
	feats.clear(); free_t = K.FREE_T; free_dash = true; dash_ok = true; dash_cd = 0; w.emit("unbound", {"p": p})
func _bind(why: String) -> void: free_t = 0.0; free_cd = K.FREE_REST; w.emit("bound", {"p": p, "why": why})
## the way right through the beast, or nothing: too far, or something between
func _through() -> Vector2:
	var best := Vector2.ZERO; var bl := K.BREAK_FAR
	for t in (targets.call() if targets.is_valid() else []):
		if not t.what is String: continue
		var q: Vector2 = t.r.get_center(); var l := q.distance_to(p); if l < bl and not w.blocked(p, q): bl = l; best = (q - p).normalized()
	return best
## another kind of blow than the last two: the flow grows
func _feed(fam: String) -> void:
	flow_t = K.FLOW_T; if fam in fams: return
	fams.append(fam); if fams.size() > 2: fams.pop_front()
	flow = mini(flow + 1, K.FLOW_MAX)
func _trap() -> bool:
	if not ground or trap_cd > 0 or stun > 0 or not targets.is_valid(): return false
	trap_cd = K.TRAP_REST; w.trap = {"x": p.x + face * 0.9, "y": p.y - T.HY, "t": K.TRAP_T}; w.emit("trap", {"p": Vector2(w.trap.x, w.trap.y)}); return true
func _smash(g: World.Solid) -> void: g.on = false; w.emit("smash", {"s": g, "p": p, "v": v})

# ------------------------------------------------------------------ hurt
var high := 0.0; var numb := false      # PRACTICE: everything hits him as before, but no knot opens
func hurt(from: Vector2, why: String) -> bool:
	if safe > 0 or dead: return false
	if dash_t > 0:
		if dash_n <= K.SLIP and not slipped and why in K.SLIPPED: slipped = true; _gift("slip"); w.emit("slip", {"p": p, "why": why})
		return false
	if parry_t > 0 and why in K.GUARDED: _guard(from, why); return false
	if wv.save(): return false
	if why == "puppet" and wv.shields(): w.emit("whirl_save", {"p": p}); return false
	wv.drop(); wv.sewn.clear()
	hearts -= 0 if numb else 1; safe = T.SAFE_T; if free_t > 0: w.emit("bound", {"p": p, "why": "hurt"})
	_calm(); feats.pop_back(); tbuf = 0; if a: a.cool = 0.3
	a = null; zip_t = 0; stole = false; _off(); bank *= 0.5
	var soft: bool = w.j != null and not targets_on(); var side := signf(p.x - from.x) if absf(p.x - from.x) > 0.01 else -face; v = Vector2(side * 3.5, 7.0) if soft else Vector2(side * 9.0, 11.0); stun = 0.15 if soft else 0.22;      # on the way he stumbles, in the fight he is thrown
	ground = false; dash_ok = true; w.emit("hurt", {"p": p, "why": why, "left": hearts})
	if hearts <= 0: die(why)
	return true
func targets_on() -> bool: return targets.is_valid() and not targets.call().is_empty()
## what a well timed defence gives: a moment for the counter, the dash back, flow
func _gift(fam: String) -> void: feat(fam); recent.clear(); counter_t = K.COUNTER; dash_ok = true; dash_cd = 0; _feed(fam)
func _guard(from: Vector2, why: String) -> void:
	parry_t = 0; safe = maxf(safe, 0.45); _end(); wind = -1; held = 0; face = signf(from.x - p.x) if absf(from.x - p.x) > 0.01 else face; v = Vector2(-face * 7.0, maxf(v.y, 0.0)); _gift("guard")
	w.emit("guard", {"p": p + Vector2(face * 0.8, 0.2), "why": why}); if why == "puppet": w.puppets.met(from)
	elif why in ["swat", "twirl"]: w.strong.met()
	elif on_guard.is_valid(): on_guard.call(why)
func die(why: String) -> void:
	if dead: return
	wv.clear(); dead = true; dead_t = 0; deaths += 1; sad[check] = sad.get(check, 0) + 1; a = null; _off(); w.emit("die", {"p": p, "why": why})

# ------------------------------------------------------------------ boxes
func _move(d: Vector2) -> void:
	var n := ceili(maxf(absf(d.x), absf(d.y)) / 0.2); n = maxi(n, 1); var was := ground; ground = false
	for k in n: _step(d / n)
	if ground and a == null and ground_s and cl.touch(ground_s): return
	if ground:
		if not was: w.emit("land", {"p": p, "speed": air_time})
		dash_ok = true
func _step(d: Vector2) -> void:
	p.x += d.x
	for s in w.solids:
		if not s.on or s.kind == "thin": continue
		var b := body(); if not s.r.intersects(b): continue
		var up := s.r.end.y - b.position.y
		if up < 0.03 or b.end.y - s.r.position.y < 0.03: continue      # resting on it or brushing under it is not running into it (positions are 32 bit: 200 m out they are a hair off)
		if up > 0 and up < w.step and v.y <= 6.0 and not _full(Vector2(p.x, s.r.end.y + T.HY + 0.01)): p.y = s.r.end.y + T.HY + 0.001; continue      # the lip of a ledge
		if s.kind == "gate" and v.length() > 13.0: _smash(s); continue
		if w.props and w.props.burst(s, self): continue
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
