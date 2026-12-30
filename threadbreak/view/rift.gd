extends "res://view/war.gd"
# THE DUEL as main.gd plays it: stage, eye, film shots, the picture that is cut (view/slice.gd), names of techniques, sounds. Rules: sim/duel.gd, picture: view/rift_place.gd, design: docs/2026-12-29-sever.md, docs/2026-12-29-third-side.md
const RiftPlace := preload("res://view/rift_place.gd"); const PilotD := preload("res://sim/pilot_duel.gd"); const Slice := preload("res://view/slice.gd")
var sheet: CanvasLayer; var near_k := 0.0; var lean_ := 0.0; var pop_t := 9.0; var clash_pop := []; var punch := 0.0; var guards_t := 9.0; var up_n := 0; var hum_t := 0.0
func _init() -> void:
	KEY = "duel"; INTRO = 8.6; WHY = {"blade": "HIT AS THE RING CLOSES ON HIM", "wave": "JUMP OVER IT", "half": "HIT IT BACK AS THE RING CLOSES", "cut": "LEAVE THE RED LINE", "rush": "HIT WHEN THE RING CLOSES", "clash": "ONE HIT FOR EACH RING", "flick": "HIT AS THE RING CLOSES", "torn": "LET GO WHEN HE PULLS", "sea": "STAY ON THE ROOFS"}
	HINT = {"d_open": ["HIS GUARD IS DOWN: HIT HIM", "%hit, %hit, %hit, then step back", "HIT, HIT, HIT, then step back", "X / square a few times, then step back"], "d_meet": ["HIT AS THE RING CLOSES", "%hit once, not before. Or %dash through him", "HIT once, not before. Or DASH through him", "X / square once, not before. Or R1 through him"], "d_red": ["RED FLOOR: GET OUT", "Run, or %dash", "Run, or DASH", "Run, or R1"], "d_wave": ["JUMP OVER IT", "%jump", "JUMP", "Cross / A"], "d_up": ["HIS GUARD IS UP", "Wait for his blow, meet it, then %hit", "Wait for his blow, meet it, then HIT", "Wait for his blow, meet it, then strike"], "d_gift": ["HIS LINE HANGS ON YOU: HIT", "%hit: you fly to him", "HIT: you fly to him", "X / square: you fly to him"], "d_cut": ["GET OFF THE RED LINE", "or DASH through it with %dash", "or DASH through it", "or dash through it: R1"], "d_rush": ["HIT WHEN THE RING CLOSES", "%hit once, just as it reaches him", "HIT once, just as it reaches him", "X / square once, just as it reaches him"], "d_fly": ["FLY OUT OF THE RED", "Stick to fly, %dash rolls through", "Stick to fly, DASH rolls through", "Stick to fly, R1 rolls through"], "d_road": ["JUMP THE LOW, GO ROUND THE TALL", "%jump over it, %dash goes through it", "JUMP over it, DASH goes through it", "Cross / A, and R1 goes through"], "d_rain": ["HE IS ON HIS KNEES: HIT", "%hit now: NEEDLE RAIN", "HIT now: NEEDLE RAIN", "X / square now: NEEDLE RAIN"], "d_sew": ["HOLD THREAD TO SEW. LET GO WHEN HE PULLS", "Hold %thread", "Hold THREAD", "Hold R2"]}
func stand_in(pl, dt: float):
	if s.deep.on: return m.place.deep.turn(m.weaver, pl, dt)
	m.place.deep.leave(m.weaver); return pl
func new_place(): return RiftPlace.new()
func far() -> int: return m.prefs.far_duel
func reach(k: int) -> void: m.prefs.far_duel = maxi(m.prefs.far_duel, k)
func can_reach(k: int) -> bool: return s.reached(k, m.pl)
func setup(main) -> void:
	m = main; w = m.w; s = w.sky; pilot = PilotD.new(); pilot.w = w; pilot.pl = m.pl; pilot.react = float(m._arg("--late=", "0.05")); pilot.sloppy = int(m._arg("--sloppy=", "0")); m.place.link(m.bits, m.prefs); m.place.him.grain_ = m.place.grain; m.place.m_hit = _tower_down; sheet = Slice.new(); m.place.add_child(sheet); sheet.setup(m.prefs)
func fresh() -> void: end_t = -1.0; free_ = false; shot = {}; blend = 0.0; chain_pop = 9.0; tower_n = 0; m.sfx.fresh(); near_k = 0.0; lean_ = 0.0; m.place.fresh(); m.place.show_ = {}; sheet.clear(); s.quiet = m.mode == "title" or m.intro > 0.0; if m._arg("--hp=", "") != "": s.him.hp = float(m._arg("--hp=", ""))      # for pictures: the scene after the place comes soon
## the tower is down: where it struck
func _tower_down(p: Vector2, d: Vector2) -> void:
	var P = m.place; var S_ = m.sfx; S_.big("mega", -1, 0.8, 0.4); S_.play("crumble", 1, 0.9); S_.soon("boom", 0.3, -4.0, 0.9); m.shake(1.0); m.buzz(55); P.pulse = 1.0; P.hit_at = Vector3(p.x, p.y, 0); P.blasts.boom(p, 4.5, 1.0); m.bits.dust(p, 16, 11.0, 1.4, Color(0.8, 0.8, 1.0, 0.5)); m.bits.ring(p, 7.0, PALE, 0.45, 0.14); m.bits.sparks(p, Vector2.UP, 30, 24, Color("FF9AA8")); m.marks.debris(p, 18, 18, Color("D8D4F4"), 0.4, Vector2.UP, 0.42); m.marks.debris(p, 8, 14, Color("4A5AA8"), 0.2, d, 0.6)
func done() -> void: m.place.show_ = {}; shot = {}; blend = 0.7; from_ = m.cam.transform; s.quiet = false; s.him.until = s.him.t + 0.45; m.place.moon_cut = 1.0
## the title: the two of them on the last roof, the cut moon between them
func poster() -> void:
	var pl = m.pl; pl.numb = false; pl.p = Vector2(9.6, 1.0); pl.prev = pl.p; pl.v = Vector2.ZERO; pl.ground = true; pl.face = 1.0; s.time += T.DT; s.quiet = true; s.him.p = Vector2(14.3, T.HY); s.arm.feet = true; s.him.v = Vector2.ZERO; s.him.face = -1.0; s.him.st = "drift"; s.him.hit_t = 9.0; m.place.moon_cut = 1.0; m.place.poster_ = true

# ------------------------------------------------------------------ the eye while he plays: both of them, always
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; if m.mode == "title": return Vector3(13.0, 6.0, 24.0)
	var q: Vector2 = s.him.p; if s.clash_t >= 0.0: q = s.clash_mid; p = q
	if s.ball_t >= 0.0 or s.knot_t >= 0.0: q = q.lerp(s.ball_p, 0.4)
	var c := p.lerp(q, 0.46); var close: bool = s.arm.on(); var need_x := absf(p.x - q.x) * 0.5 + (4.6 if close else 6.5); var need_y := absf(p.y - q.y) * (0.36 if close else 0.5) + (4.3 if close else 5.6); var z := clampf(maxf(need_x / (tn * asp), need_y / tn), (15.5 if not m.hud.touch else 17.0) if close else 19.0 if s.chain > 1 or s.him.open_() else 23.0, 38.0)      # in a chain it comes nearer
	var y := c.y + (2.0 if close else 0.9); if s.at == 0 and not close: y = maxf(y, 4.4)
	if s.deep.on: return Vector3(s.deep.O.x, s.deep.O.y + 1.5, 10.5)
	if s.at == 4: return Vector3(620.0, 6.2, 30.0) if not s.over else _home(tn, asp)
	var h := z * tn; y = maxf(y, q.y + 3.4 - h); y = clampf(y, p.y + 3.4 - h, p.y - (4.6 if m.hud.touch else 2.8) + h); return Vector3(clampf(c.x, p.x + 4.0 - h * asp, p.x - 4.0 + h * asp), y, z * (1.0 - 0.07 * punch))      # a heavy blow pulls the eye in for a moment
func _home(_tn: float, _asp: float) -> Vector3: var p: Vector2 = m.pl.p; return Vector3(p.x + 4.5, p.y + 3.2, 25.0)
func open_eye() -> Vector3: return Vector3(5.0, 4.4, 24.0)

# ------------------------------------------------------------------ film
const LIVE := ["rain", "drop", "dodge", "won", "burst"]      # shots in which he plays on: his buttons and signs stay
func filming() -> bool: return not shot.is_empty() and not shot.k in LIVE or m.intro > 0 or not s.act.is_empty()
func film(cam: Camera3D, real: float) -> void:
	m.place.blasts.thin = 0.4 if m.level >= 3 else 1.0; chain_pop += real; punch = maxf(0.0, punch - real * 4.5); guards_t += real; last_gold += real; pop_t += real; if m.paused: return
	_sheet(cam, real); if m.warm_n > 0: sheet.imp = 0.05 if m.warm_n > 3 else 0.0; cam.far = 400.0
	if m.warm_n > 0: return
	m.art.sky.visible = not s.deep.on; _film(cam, real); m.place.eye_now = cam.global_position; m.place.deep.sky.position = cam.global_position      # the sky goes with the eye, not one picture behind it
	var far_: float = 400.0 if s.deep.on else 160.0; if cam.far != far_: cam.far = far_; if not s.deep.on: cam.fov = 36.0
func _film(cam: Camera3D, real: float) -> void:
	var pl = m.pl; var p := Vector3(pl.p.x, pl.p.y, 0); var play := cam.transform; var h := Vector3(s.him.p.x, s.him.p.y, 0)
	if m.intro > 0: _film_open(cam, INTRO - m.intro); from_ = cam.transform; blend = 0.7; return
	if m.mode == "title": _look(cam, Vector3(2.0 + 0.4 * sin(m.started * 0.23), 1.5 + 0.15 * sin(m.started * 0.31), 14.0), Vector3(7.6, 4.1, -4.0)); return
	if not s.act.is_empty() and m.prefs.zooms: _scene(cam, p, h); from_ = cam.transform; blend = 0.6 if not s.deep.on else 0.0; de = cam.position; return
	if not shot.is_empty() and m.prefs.zooms:
		shot.t += real; var t: float = shot.t; match shot.k:
			"free":
				if t - real <= 3.3 and t > 3.3: m.hud.tale("YOU DID NOT CUT HIM. YOU SEWED HIM", 2.8)
				if t < 1.5: var u := t / 1.5; var mid := (h + p) * 0.5; _look(cam, mid + Vector3(-5.0 + 2.0 * u, 0.6, 11.5), mid + Vector3(0.6, 0.5, 0), 0.12 - 0.1 * u); m.slow = minf(m.slow, 0.30)
				elif t < 3.0: var u := (t - 1.5) / 1.5; _look(cam, h + Vector3(-14.0, 3.0 + 2.0 * u, 26.0 + 5.0 * u), h + Vector3(-1.0, 1.0, 0)); m.slow = minf(m.slow, 0.6)
				elif t < 11.0: var u := smoothstep(0.0, 1.0, (t - 3.0) / 6.0); _look(cam, p + Vector3(-5.5 - 5.0 * u, 0.6 + 2.6 * u, 9.0 + 16.0 * u), p + Vector3(10.0, 5.5, -9.0))
				else: _cut_back(cam)
			"rain":      # NEEDLE RAIN: round the two of them, another side with every blow
				if s.rain_t < 0.0: shot = {}
				else:
					var i: int = s.rain_i; if shot.get("i", -1) != i: shot["i"] = i
					var end_: bool = i >= s.M.rains; var yaw_: float = SIDES[i % SIDES.size()] if not end_ else 0.25 * s.rain_side; var c := h + Vector3(0, 1.0, 0); shot["y"] = lerpf(shot.get("y", 0.0), yaw_, 1.0 - exp(-real * 13.0)); shot["r"] = lerpf(shot.get("r", 10.0), 8.8 if not end_ else 13.0, 1.0 - exp(-real * 9.0)); var tilt: float = lerpf(shot.get("e", 0.0), LIFT[i % LIFT.size()] if not end_ else -0.20, 1.0 - exp(-real * 12.0)); shot["e"] = tilt; var ya: float = shot.y; var r_: float = shot.r * (1.0 if not m.hud.touch else 1.12); _look(cam, c + Vector3(sin(ya) * cos(tilt), sin(tilt), cos(ya) * cos(tilt)) * r_, c + Vector3(0, 0.0 if not end_ else 2.0, 0), ya * 0.22); if s.deep.on: cam.fov = 50.0
					if end_: m.slow = minf(m.slow, 0.55)
			"drop":      # and down with him, through the city
				var L: Vector2 = shot.d; var u := t / 0.6; _look(cam, h + Vector3(-L.x * 5.0, (6.0 if s.at == 0 else 1.6) - 2.5 * u, 11.0 + 4.0 * u), h + Vector3(L.x * 2.0, -1.0 if s.at == 0 else 0.6, -2.0), 0.20 * L.x * (1.0 - u)); m.slow = minf(m.slow, 0.42 + 0.4 * u); if t > 0.6: shot = {}
			"dodge":      # through his line: time goes thick, and one sees it pass
				var u := t / 0.62; var f_: float = shot.f; _look(cam, p + Vector3(-f_ * (5.2 - 2.4 * u), -0.9 + 0.5 * u, 6.4 + 1.6 * u), p.lerp(h, 0.22) + Vector3(0, 0.5, -1.0), 0.14 * f_ * (1.0 - u)); m.slow = minf(m.slow, 0.22 + 0.4 * u * u); if t > 0.62: shot = {}; m.sfx.play("slow_out", -6)
			"won":      # over his shoulder: the other one goes through house after house
				var L: Vector2 = shot.d; var u := t / 0.7; _look(cam, p + Vector3(-L.x * (3.4 + 1.5 * u), 1.5, 5.6 + 5.0 * u), h + Vector3(0, 0.3, -1.0), -0.12 * L.x * (1.0 - u)); m.slow = minf(m.slow, 0.38 + 0.4 * u); if t > 0.7: shot = {}
			"burst":      # the ball of all he has cut
				var u := t / 0.8; var a_: float = (0.9 - 1.5 * u) * shot.f; _look(cam, Vector3(shot.p.x, shot.p.y, 0) + Vector3(sin(a_) * 14.0, -2.0 + 3.0 * u, cos(a_) * 14.0 + 3.0 * u), Vector3(shot.p.x, shot.p.y + 0.5, -1.0), 0.14 * shot.f * (1.0 - u)); m.slow = minf(m.slow, 0.35 + 0.4 * u); if t > 0.8: shot = {}
			"eye":      # at the giant's face, then he is thrown back over the whole blade
				if t < 1.0: var u := t / 1.0; var z_: float = shot.get("f", 1.0); var f := Vector3(s.deep.O.x, s.deep.O.y + 8.5, -9.0); _look(cam, f + Vector3(z_ * (19.0 - 9.0 * u), -3.0 + 3.0 * u, 22.0 - 1.0 * u), f + Vector3(z_, 0.5, 0.0), z_ * (0.2 - 0.2 * u)); cam.fov = 50.0; m.slow = minf(m.slow, 0.35)
				else: shot = {}; de = Vector3(p.x, p.y + 2.0, 15.0); dfov = 66.0
		if s.deep.on: blend = 0.0
		from_ = cam.transform; blend = 0.55 if shot.is_empty() and not s.deep.on else blend; return
	shot = {}; if s.deep.on: _deep_eye(cam, real, p, h); return
	# blade on needle: near, and leaning from beat to beat
	var on: bool = s.clash_t >= 0.0 and m.prefs.zooms; near_k = move_toward(near_k, 1.0 if on else 0.0, real * (5.0 if on else 2.6)); lean_ = lerpf(lean_, (1.0 if s.clash_i % 2 else -1.0) if on else 0.0, 1.0 - exp(-real * 6.0))
	if near_k > 0.0: var c := Vector3(s.clash_mid.x, s.clash_mid.y, 0); var k := smoothstep(0.0, 1.0, near_k); var o := cam.transform; _look(cam, c + Vector3(5.0 * lean_, 1.0, 15.0), c + Vector3(0, 0.1, 0), 0.10 * lean_); cam.transform = o.interpolate_with(cam.transform, k); from_ = cam.transform; return
	if blend > 0.0: blend = maxf(0.0, blend - real); var u := smoothstep(0.0, 1.0, blend / 0.6); cam.transform = play.interpolate_with(from_, u)
## behind him: it lags a little, rolls with him, and the faster it goes the wider it sees
const SIDES := [0.0, -0.85, 0.55, 0.95, -0.35, -1.0, 0.75, 0.15]; const LIFT := [0.05, -0.25, 0.30, -0.10, 0.42, 0.0, -0.32, 0.12]
var de := Vector3.ZERO; var dfov := 54.0; var droll := 0.0; var dto := Vector3.ZERO; var dt_ := 0.0
func _deep_eye(cam: Camera3D, real: float, p: Vector3, h: Vector3) -> void:
	var D = s.deep; var O := Vector3(D.O.x, D.O.y, 0); var clash: bool = s.clash_t >= 0.0; var zoom_: bool = m.prefs.zooms; dt_ += real; var goal: Vector3; var to: Vector3; var fov := 46.0
	if D.k == "fly":
		goal = Vector3(lerpf(O.x, p.x, 0.80), minf(O.y + (p.y - O.y) * 0.74 + 1.3, p.y + 1.7), 8.4); to = Vector3(lerpf(p.x, h.x, 0.42), lerpf(p.y, h.y, 0.42) + 0.5, -26.0); fov += 0.28 * D.boost + (15.0 if s.f != null and s.f and zoom_ else 0.0)
		if clash: var c := Vector3(s.clash_mid.x, s.clash_mid.y, 0); goal = c + Vector3(4.0 * lean_, 0.9, 10.6); to = c + Vector3(0, 0.2, -1.0); lean_ = lerpf(lean_, 1.0 if s.clash_i % 2 else -1.0, 1.0 - exp(-real * 6.0)) if zoom_ else 0.0
	else:
		goal = Vector3(O.x + (p.x - O.x) * 0.72, O.y + 3.3 + (p.y - O.y) * 0.45, 8.8); to = Vector3(O.x + (p.x - O.x) * 0.5, O.y + 1.4, -26.0); fov = 49.0 + 0.2 * D.boost
		if D.st == "leap": var u := clampf(D.t / D.M.leap, 0, 1); goal = p + Vector3(5.0 * u, -1.6 * u + 1.6, 9.4 - 1.5 * u); to = p.lerp(Vector3(O.x, O.y + 9.5, -11.0), 0.35 + 0.3 * u); fov += 12.0 * u
		elif D.st == "hurl": goal = p + Vector3(0, 2.4, 11.0); to = Vector3(O.x, O.y + 6.0, -30.0); fov = 60.0
	if de.distance_to(goal) > 60.0: de = goal; dto = to
	var e := 1.0 - exp(-real * (7.5 if not clash else 13.0)); de = de.lerp(goal, e); dto = dto.lerp(to, 1.0 - exp(-real * (9.0 if not clash else 16.0))); if not zoom_: fov = minf(fov, 58.0)
	dfov = lerpf(dfov, fov, 1.0 - exp(-real * 7.0)); droll = lerpf(droll, clampf(-m.pl.v.x * 0.009, -0.16, 0.16) if zoom_ else 0.0, 1.0 - exp(-real * 6.0)); var k: float = m.trauma * m.trauma * m.prefs.shake / 8.0 * 0.45; var tt := dt_ * 31.0; _look(cam, de + Vector3(sin(tt * 1.1) * k, cos(tt * 1.37) * k, 0), dto, droll + sin(tt * 0.9) * k * 0.05); cam.fov = dfov
func _sheet(cam: Camera3D, real: float) -> void:
	var S_ = sheet; var goal: float = 0.0; if s.at == 4 and s.act.is_empty() and not s.over: goal = 0.060
	S_.gap = lerpf(S_.gap, goal * (1.0 if not s.whole_ else 0.0), 1.0 - exp(-real * 7.0)) if goal > 0.0 or s.at == 4 or s.act.get("k", "") == "third" and not s.act.moved else 0.0; S_.sewn = lerpf(S_.sewn, s.sewn, 1.0 - exp(-real * 14.0)); S_.pull = lerpf(S_.pull, {"": 0.0, "tell": 0.5, "live": 1.0}[s.pull], 1.0 - exp(-real * 12.0)); S_.gap_n = Vector2(0.970, 0.243); S_.gap_o = 0.0
	if S_.gap < 0.0015: S_.gap = 0.0
	S_.names.at = lerpf(S_.names.at, 0.80 if s.rain_t >= 0.0 else 0.72 if cam and m.intro <= 0.0 and s.act.is_empty() and m.pl.p.y > cam.position.y - 1.5 else 0.32, 1.0 if S_.names.t < 0.02 else 0.0); S_.tick(real)      # a name never over him: he is above, it is below
## the opening (10.0): in every shot of it something is cut, dodged or struck
func _film_open(cam: Camera3D, t: float) -> void:
	var P = m.place; var p := Vector3(m.pl.p.x, m.pl.p.y, 0); var h := Vector3(s.him.p.x, s.him.p.y, 0); var c := (p + h) * 0.5
	if t < 1.7: var u := t / 1.7; _look(cam, Vector3(66.0 - 34.0 * u, 20.0 - 8.0 * u, 27.0 - 5.0 * u), Vector3(46.0 - 34.0 * u, 13.0 - 4.0 * u, -14.0 + 6.0 * u), 0.16 - 0.10 * u)      # along the skyline, as fast as his cut
	elif t < 2.9: var u := (t - 1.7) / 1.2; _look(cam, h + Vector3(-3.4 + 1.4 * u, -0.8 + 0.2 * u, 7.6 - 1.4 * u), h + Vector3(0.7, 1.15, 0.0), 0.10 - 0.05 * u)
	elif t < 4.6: var u := (t - 2.9) / 1.7; _look(cam, Vector3(8.0 + 2.0 * u, 2.6, 24.0 + 4.0 * u), Vector3(17.0, 9.0, -10.0), -0.03 - 0.03 * u)
	elif t < 6.5: var u := (t - 4.6) / 1.9; _look(cam, p + Vector3(-4.6 + 9.4 * smoothstep(0.0, 1.0, u), -0.5 + 1.2 * u, 7.6 - 1.0 * sin(u * PI)), p + Vector3(0.6 - 1.2 * u, 0.6, 0.0), 0.12 - 0.24 * u); m.slow = minf(m.slow, 0.55)      # round him, while three lines miss him
	elif t < 7.7: var u := (t - 6.5) / 1.2; _look(cam, c + Vector3(4.6 - 9.6 * u, 0.2 + 0.5 * u, 7.4 + 2.2 * u), c + Vector3(0, 0.4, 0), -0.12 + 0.2 * u); m.slow = minf(m.slow, 0.45)
	else: var u := smoothstep(0.0, 1.0, (t - 7.7) / 0.9); _look(cam, (c + Vector3(-5.0, 0.7, 9.6)).lerp(Vector3(9.5, 4.4, 24.0), u), (c + Vector3(0, 0.4, 0)).lerp(Vector3(9.5, 4.4, 0.0), u)); P.show_["go"] = true
func intro(real: float) -> void:
	var P = m.place; var S_ = m.sfx; var pl = m.pl; s.quiet = true; var was: float = m.intro; m.intro = maxf(0.0, was - real)
	var at := func(q: float) -> bool: return was > INTRO - q and m.intro <= INTRO - q
	if at.call(0.03): P.moon_cut = 0.0; m.hud.tale("THE KING HAD ONE LAST HAND", 1.9); S_.play("riser", -4, 1.05)
	for i in 4: if at.call(0.22 + 0.37 * i): var q := Vector2(58.0 - 9.0 * i, 13.0 - 1.0 * i); var d := Vector2(1, [0.35, -0.3, 0.2, -0.4][i]).normalized(); P.slash(q, d, i == 3); P.cut_city(q, d, 3); sheet.cut(m.cam, q, d, 0.018 + 0.006 * i, 0.25); S_.play("cut", -3 + i, 0.86 + 0.07 * i); S_.soon("crumble", 0.16, -9 + i, 1.0 + 0.1 * i); S_.play("pass", -4); m.shake(0.35 + 0.1 * i)
	if at.call(1.7): P.him.snap = 0.0; S_.quiet(0.12); S_.soon("snip", 0.10, 1.0, 0.8)
	if at.call(1.85): m.hud.tale("SEVER. HE CUTS", 1.4); S_.soon("sever", 0.1, -3.0)
	if at.call(2.75): S_.play("hush", -1, 1.0); S_.quiet(0.75)
	if at.call(3.42):      # one line, and the moon is in two
		var d := Vector2(0.85, 0.52); P.slash(Vector2(17, 9), d, true); P.cut_city(Vector2(17, 9), d, 6); P.moon_cut = 1.0; P.flash = 1.0; P.him.cut(); sheet.cut(m.cam, Vector2(17, 9), d, 0.09, 0.5); sheet.impact(0.07); S_.big("world", 1, 1.0, 0.7); S_.play("cut", 0, 0.8); S_.soon("crumble", 0.35, -2.0, 0.85); m.shake(1.0); m.buzz(60)
	if at.call(4.6): m.hud.tale("YOU BIND", 1.6); S_.play("slow_in", -2, 1.0)
	for i in 3: if at.call(4.8 + 0.55 * i):      # three lines for him, and each is where he has just been
		var a: Vector2 = pl.p; pl.v = Vector2([6.5, -5.0, 7.5][i], [13.0, 11.0, 15.0][i]); pl.ground = false; pl.coyote = 0.0; var d: Vector2 = [Vector2(0.25, 1), Vector2(-0.45, 1), Vector2(0.1, 1)][i].normalized(); P.slash(a, d, false); P.him.cut(); sheet.cut(m.cam, a, d, 0.03, 0.2); S_.play("cut", 0, 1.0 + 0.06 * i); S_.play("dash", -4, 1.1); S_.soon("kiai", 0.05, -4.0); m.shake(0.4); m.buzz(16)
		m.bits.sparks(a + Vector2(0, -0.8), Vector2.UP, 14, 15, Color("FF8090")); m.marks.debris(a + Vector2(0, -0.8), 6, 10, Color("E8E4F8"), 0.2, Vector2.UP, 0.26); P.streak(a, a + pl.v.normalized() * 4.0, false)
	if at.call(6.2): S_.play("hush", 0, 1.5); S_.quiet(0.28)
	if at.call(6.5): pl.p = Vector2(7.6, 6.2); pl.prev = pl.p; pl.ground = false; pl.v = Vector2(2, 5); s.him.p = Vector2(9.8, 6.5); s.him.v = Vector2.ZERO; s.him.goal = s.him.p; P.streak(Vector2(2.0, 1.5), pl.p, true); _meet_()
	for i in 2: if at.call(6.8 + 0.27 * i): pl.v = Vector2(1.0, 6.0); _meet_()
	if at.call(7.45): S_.big("mega", 0, 1.1); S_.play("yell", -4); pl.v = Vector2(-9.0, 9.0); s.him.goal = Vector2(17.0, 6.0); s.him.v = Vector2(24.0, 4.0); var c: Vector2 = (pl.p + s.him.p) * 0.5; m.bits.ring(c, 5.0, GOLD, 0.4, 0.10); m.bits.sparks(c, Vector2.ZERO, 44, 26, GOLD); sheet.impact(0.07); m.shake(1.0); m.buzz(60); P.cut_city(c, Vector2(1, 0.12).normalized(), 4)
	if at.call(7.8): S_.play("go", -3, 1.0)
	if m.intro <= 0: done()
## needle on blade, in the opening
func _meet_() -> void: var c: Vector2 = (m.pl.p + s.him.p) * 0.5; m.pl.face = 1.0; m.place.him.cut(); m.sfx.play("steel", 1); m.sfx.play("strike", -4, 0.9); m.stop = maxf(m.stop, 0.07); m.shake(0.7); m.place.blasts.glint(c, 1.1, 0, 0.12); m.bits.sparks(c, Vector2.ZERO, 26, 22, GOLD); m.bits.ring(c, 2.4, PALE, 0.3, 0.12); m.place.pulse = 1.0; m.buzz(24)
## from one place to the next: s.act runs, nobody can be hurt. A blow, a fall or a cut in every shot (10.0)
func _scene(cam: Camera3D, p: Vector3, h: Vector3) -> void:
	var t: float = s.act.t; var a := Vector3(s.act.a.x, s.act.a.y, 0); var H: float = s.turn_at(); var L: float = s.act["for"]; match s.act.k:
		"fall":
			if t < 0.95: var u := t / 0.95; _look(cam, a + Vector3(-5.5 + u, 0.2, 7.0 + u), a + Vector3(9.0, 6.0 + 1.5 * u, -2.0), 0.10)
			elif not s.act.moved: var u := (t - 0.95) / (H - 0.95); _look(cam, a + Vector3(3.0 + 5.0 * u, 7.0 + 5.0 * u, 32.0 + 7.0 * u), a + Vector3(7.0, 8.0 - 5.0 * u, -14.0), -0.10 * u)
			else: var u := clampf((t - H) / (L - H), 0, 1); var c := (p + h) * 0.5 + Vector3(0, 1.0, 0); _look(cam, c + Vector3(-7.0 + 13.0 * u, 3.6 - 3.6 * u, 12.0 + 11.0 * u * u), c + Vector3(0.0, -0.4 + 0.4 * u, -1.0), 0.28 * (1.0 - u))      # round the two of them, falling
		"third":      # the picture was flat. He cuts it, and it turns
			cam.fov = 36.0; if t < 1.1: var u := t / 1.1; _look(cam, h + Vector3(-3.6 + 1.2 * u, -0.9, 7.8 - 1.4 * u), h + Vector3(0.5, 1.1, 0.0), 0.12 - 0.12 * u)
			elif not s.act.moved: var u := (t - 1.1) / (H - 1.1); _look(cam, p + Vector3(1.6, 0.4, 12.5 - 3.0 * u), p + Vector3(1.6, 0.4, 0.0), 0.05 * u)
			else:
				var v := clampf((t - H) / (L - H), 0, 1); var q := smoothstep(-0.10, 0.74, v); var ang := PI / 2 * (1.0 - q); var r := lerpf(8.0, 10.0, q); _look(cam, p + Vector3(sin(ang) * r, 0.5 + 1.1 * q, cos(ang) * r), p + Vector3(0, 0.5 * q, -2.0 - 24.0 * q * q), -0.32 * sin(v * PI)); cam.fov = lerpf(66.0, 54.0, q); dfov = cam.fov; dto = Vector3(p.x, p.y + 0.5, -26.0)
		"paper":      # white. Something small on a wide road. Then one looks up
			var O := Vector3(1400, 60, 0); if not s.act.moved: var u := clampf(t / H, 0, 1); _look(cam, p + Vector3(1.8 - 1.0 * u, 0.6, 7.0 - 1.5 * u), h.lerp(p, 0.4) + Vector3(0, 0.6, -30.0), 0.35 * u); cam.fov = 56.0 + 42.0 * u * u * u
			else:
				var v := t - H; if v < 1.15: var u := v / 1.15; _look(cam, p + Vector3(2.6 - 1.2 * u, 7.5 - 4.5 * u, 6.0 + 0.8 * u), p + Vector3(0, -2.4 + 1.2 * u, -4.5), 0.42 * (1.0 - u)); cam.fov = 62.0      # down with him, the road comes up
				else: var u := smoothstep(1.15, 1.9, v); var w := smoothstep(2.6, L - H - 0.1, v); _look(cam, O + Vector3(1.4 * (1.0 - w), 1.2 + 2.1 * w, 8.4 + 1.0 * w), O + Vector3(0.4 * (1.0 - w), lerpf(0.6 + 6.4 * u, 4.2, w), -26.0), 0.09 * (1.0 - w) * u); cam.fov = lerpf(66.0, 49.0, w)      # low, behind him, and somebody stands up
				dfov = cam.fov; dto = O + Vector3(0, 4.2, -26.0)
		"last":
			if not s.act.moved: var u := t / H; var f := Vector3(1400, 68.5, -11.0); _look(cam, f + Vector3(24.0 - 8.0 * u, -8.0 + 4.0 * u, 32.0 + 12.0 * u), f + Vector3(0, -3.0, -4.0), 0.16 - 0.16 * u); cam.fov = 58.0
			else: var u := clampf((t - H) / (L - H), 0, 1); cam.fov = 36.0; _look(cam, Vector3(612.0 + 8.0 * u, 2.4 + 3.8 * u, 17.0 + 13.0 * u), Vector3(620.0, 5.0 + 1.2 * u, 0.0), 0.10 * (1.0 - u))
	var k: float = m.trauma * m.trauma * m.prefs.shake / 8.0 * 0.45; var tt := t * 31.0; cam.position += Vector3(sin(tt * 1.1) * k, cos(tt * 1.37) * k, 0)
var act_was := 0.0
func _acts() -> void:
	if s.act.is_empty(): act_was = 0.0; return
	var t: float = s.act.t; var P = m.place; var S_ = m.sfx; var B = m.bits; var H: float = s.turn_at()
	var at := func(q: float) -> bool: return act_was < q and t >= q
	match s.act.k:
		"fall":
			if at.call(0.02): S_.play("riser", -5, 1.75)
			if at.call(0.12): sheet.say("ONE CUT", RED, 0.8); S_.play("sever", -3)
			if at.call(0.68): S_.quiet(0.27)
			if at.call(0.95):
				var c: Vector2 = s.act.a + Vector2(10, 11); P.slash(c, Vector2(1, 0.05).normalized(), true); P.cut_city(c, Vector2(1, 0.05).normalized(), 99, true); P.him.cut(); P.flash = 1.0; sheet.impact(0.09); sheet.cut(m.cam, c, Vector2(1, 0.05).normalized(), 0.10, 0.7); S_.big("mega", 2, 0.8, 0.6); S_.play("cut", 1, 0.7); S_.play("rip", -1, 0.8); m.shake(1.0); m.buzz(80)
			for i in 4: if at.call(1.2 + 0.27 * i): var q: Vector2 = s.act.a + Vector2(-9.0 + 9.0 * i, 9.0 - 3.0 * (i % 2)); S_.play("crumble" if i % 2 == 0 else "blast", -3, 0.75 + 0.08 * i); m.shake(0.6); P.blasts.boom(q, 3.0 + i, 0.8); m.marks.debris(q, 8, 14, Color("D8D4F4"), 0.5, Vector2.UP, 0.36)      # the city comes down behind him, tower after tower
			if at.call(H + 0.02): S_.play("whirl", 0, 0.6); S_.play("pass", 0)
		"third":
			if at.call(0.05): m.hud.tale("YOU THOUGHT THE WORLD WAS FLAT", 1.5); S_.play("riser", -4, 1.15)
			if at.call(0.8): S_.play("snip", 1, 0.7)
			if at.call(1.32): S_.quiet(0.28)
			if at.call(1.6): sheet.cut(m.cam, m.pl.p + Vector2(1.6, 0.4), Vector2(0.05, 1).normalized(), 0.18, 0.7); sheet.impact(0.07); S_.big("world", 3, 0.95, 0.8); S_.play("cut", 1, 0.7); m.shake(1.0); m.buzz(70)
			for i in 4: if at.call(H + 0.35 + 0.52 * i): var d := Vector2.from_angle([0.5, 2.2, 1.2, 2.8][i]); P.slash(m.pl.p + Vector2([-2.4, 2.2, -1.8, 2.6][i], 0.6), d); P.deep.cut(2, d); S_.play("cut", -2, 0.9 + 0.06 * i); S_.play("pass", 0, 0.9 + 0.1 * i); m.shake(0.5); B.sparks(m.pl.p, d, 10, 18, RED); m.buzz(14)      # and he goes on cutting while it turns
			if at.call(H + 1.75): sheet.say("THE THIRD SIDE", CYAN, 1.4, 0.30); S_.play("boom", -2, 0.8)
		"paper":
			P.deep.flash = maxf(P.deep.flash, clampf((t - H + 0.9) / 0.9, 0, 1) if t < H + 0.05 else 0.0)
			if at.call(0.05): S_.play("riser", 0, 0.95)
			for i in 3: if at.call(0.35 + 0.45 * i): S_.play("pass", 0, 1.0 + 0.2 * i); m.shake(0.4 + 0.1 * i)
			if at.call(H - 0.10): S_.quiet(0.8)
			if at.call(H + 0.15): m.hud.tale("BEHIND EVERY PICTURE THERE IS ONLY PAPER", 1.6)
			for i in 3: if at.call(H + 1.0 + 0.3 * i): S_.big("stamp", -3 + 2 * i, 1.0 - 0.1 * i, 0.2); m.shake(0.5 + 0.2 * i); B.dust(m.pl.p - Vector2(0, 0.8), 8, 7.0, 0.9, Color(0.1, 0.1, 0.16, 0.4)); m.buzz(20 + 10 * i)      # his steps, before one sees him
			if at.call(H + 2.5): m.hud.tale("SO HE DREW HIMSELF BIGGER", 1.6)
			for i in 3: if at.call(H + 0.2 + 0.3 * i): S_.play("cut", -3, 0.9 + 0.1 * i); S_.play("pass", -2, 1.0 + 0.1 * i); P.deep.cut(3, Vector2.from_angle(0.4 + 1.1 * i)); m.shake(0.4)
			if at.call(H + 1.75): S_.big("roar_big", 3, 1.0, 0.9); m.shake(1.0); m.buzz(90); sheet.impact(0.05); P.deep.cut(3, Vector2(0.4, 1)); for i in 3: m.marks.debris(m.pl.p + Vector2(i * 3 - 3, -0.8), 6, 14, Color("20203A"), 0.0, Vector2.UP, 0.3)
		"last":
			if t < H: P.deep.torn = clampf((t - 0.35) / (H - 0.42), 0, 1)
			if at.call(0.03): S_.big("roar_big", 2, 0.85, 0.5)
			for i in 5: if at.call(0.35 + 0.33 * i): var q := Vector2(1400.0 + [-7, 6, -3, 8, 0][i], 68.0 + [3, -2, -6, 5, 0][i]); S_.play("rip" if i % 2 == 0 else "blast", -3 + i, 0.9 - 0.06 * i); m.shake(0.5 + 0.1 * i); B.sparks(q, Vector2.ZERO, 20, 26, CYAN); B.ring(q, 5.0 + i, CYAN, 0.35, 0.12); m.buzz(20)      # the needle comes out of him five times
			if at.call(H - 0.35): S_.quiet(0.35)
			if at.call(H + 0.25): sheet.say("THE LAST CUT", RED, 1.5); S_.play("sever", -2, 0.9)
	act_was = t

# ------------------------------------------------------------------ what is said
func look() -> Dictionary:
	var k: Dictionary = m.prefs.known; var p: Vector2 = m.pl.p
	var n := func(a: String, c: int) -> bool: return k.get(a, 0) < c
	if not s.act.is_empty() or s.over: return {}
	if s.at == 4: return {"k": "hit", "say": "NOW", "at": s.him.p + Vector2(0, 2.0), "go": true} if s.whole_ else {"k": "thread", "say": "LET GO" if s.pull != "" else "HOLD", "at": Vector2(620, 11.5), "go": s.pull != ""} if n.call("d_sew", 3) or s.pull != "" else {}
	var D = s.deep; var h: Vector2 = m.place.seen(s.him.p); if D.k == "run": return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 2.6), "go": D.ring_() < D.M.eye[s.hard()]} if D.st == "leap" else {}
	if s.clash_t >= 0.0: return {"k": "hit", "say": "HIT", "at": s.clash_mid + Vector2(0, 3.0), "go": s.ring() < s.M.win[s.hard()]} if n.call("d_clash", 6) else {}
	if s.him.st == "broken" and n.call("d_rain", 8): return {"k": "hit", "say": "NOW", "at": h + Vector2(0, 2.4), "go": true}
	if s.rain_t >= 0.0: return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 3.0), "go": s.ring() < s.M.rain_win[s.hard()]} if n.call("d_rain", 8) and s.rain_i >= s.M.rains else {}
	if s.him.st == "rush": return {"k": "hit", "say": "HIT", "at": h + Vector2(0, -4.6 if not D.on else 3.2), "go": s.ring() < s.M.met[s.hard()]} if n.call("d_rush", 5) else {}
	if s.knot >= 100.0 and s.knot_t < 0.0 and s.ball_t < 0.0: return {"k": "thread", "say": "HOLD", "at": p + Vector2(0, 2.8), "go": true}
	if s.gift > 0.0 and n.call("d_gift", 6): return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 2.4), "go": true}
	if s.arm.on() and s.him.st != "broken":
		var A = s.arm; if A.wave_in(m.pl) < 0.6 and n.call("d_wave", 5): return {"k": "jump", "say": "JUMP", "at": p + Vector2(0, 2.6), "go": A.wave_in(m.pl) < 0.24}
		if s.him.st == "swing" and A.o.has("red") and A.i < 1 and n.call("d_red", 5): return {"k": "dash", "say": "GET OUT", "at": h + Vector2(0, 2.6 if s.him.k == "great" else -1.0), "go": false}
		var g: float = A.next(m.pl, true); if g < 0.7 and n.call("d_meet", 8): return {"k": "hit", "say": "HIT" if g < A.N.win[s.hard()] else "WAIT", "at": A.ring_at(m.pl) + Vector2(0, 3.0), "go": g < A.N.win[s.hard()]}
	if s.him.st == "open" and n.call("d_open", 5) and (not s.arm.on() or absf(s.him.p.x - p.x) < 9.0): return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 2.0), "go": true}
	return {}
func hint() -> String:
	var k: Dictionary = m.prefs.known; if not s.act.is_empty() or s.over: return ""
	if s.at == 4: return "d_sew" if k.get("d_sew", 0) < 6 and not s.whole_ else ""
	if s.deep.k == "run": return "d_road" if s.deep.n == 0 and s.deep.st == "run" and s.deep.run < 100.0 and k.get("d_road", 0) < 4 else ""
	if s.deep.k == "fly" and not s.lines.is_empty() and k.get("d_fly", 0) < 4: return "d_fly"
	if s.him.st == "broken" and k.get("d_rain", 0) < 6: return "d_rain"
	if s.gift > 0.0 and k.get("d_gift", 0) < 3: return "d_gift"
	if s.arm.on():
		if s.arm.wave_in(m.pl) < 0.8 and k.get("d_wave", 0) < 3: return "d_wave"
		if s.him.st == "swing" and s.arm.o.has("red") and s.arm.i < 1 and k.get("d_red", 0) < 3: return "d_red"
		if s.him.st == "swing" and not s.arm.o.has("red") and k.get("d_meet", 0) < 5: return "d_meet"
		if guards_t < 2.2 and up_n >= 2 and k.get("d_up", 0) < 3: return "d_up"
	if s.him.st == "rush" and k.get("d_rush", 0) < 3: return "d_rush"
	if not s.lines.is_empty() and k.get("d_cut", 0) < 3: return "d_cut"
	return "d_open" if s.him.st == "open" and k.get("d_open", 0) < 3 else ""

# ------------------------------------------------------------------ what happens
func h_floor(p: Vector2) -> float: return s.arm._ground(p.x) if s.arm.on() else p.y - 0.8
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place; var X = P.blasts
	match e.type:
		"flash":
			S_.play("strike_go", -5, 1.2 if e.gold else 1.0); if s.him.st == "broken" or s.whole_: S_.quiet(0.12)      # the last one of a chain comes into silence
			if randf() < 0.4 and s.chain > 0: S_.play("kiai", -7, 1.0 + 0.012 * mini(s.chain, 14))
			P.streak(e.p, e.to, e.gold); B.sparks(e.p, e.p - e.to, 6, 9, CYAN if not e.gold else GOLD)
		"blow":      # how heavy it was one sees, hears and feels (11.0): the picture stands 3, 5, 8, 10 pictures, he shakes in it, the eye comes nearer
			chain_pop = 0.0; var k: int = e.tier; var soft: bool = e.get("armour", false); P.him.hurt_(k if not soft else 0, e.d); m.stop = maxf(m.stop, e.stop if not soft else 0.04); m.shake([0.16, 0.30, 0.55, 0.85][k], e.d * [0.15, 0.3, 0.5, 0.7][k]); m.buzz([9, 16, 32, 50][k]); punch = maxf(punch, [0.0, 0.25, 0.8, 1.0][k]); P.pulse = maxf(P.pulse, 0.3 + 0.2 * k)
			if soft: S_.play("steel", -8, 0.8); S_.play("hit", -8, 0.9); X.glint(p, 0.8, 2, 0.10); B.sparks(p, e.d, 5, 11, PALE)
			else:
				learn("d_open" if not e.get("flash", false) else "d_gift"); var pitch: float = 0.92 + 0.03 * mini(e.n, 12)
				match k:
					0: S_.play("strike", -5, pitch); S_.play("hit", -5, 0.95)
					1: S_.play("crit", -4, pitch); S_.play("hit", -3, 0.85); S_.play("thud", -8, 1.1)
					2: S_.play("crit", -1, 0.82); S_.big("heavy", -1, 0.9); S_.soon("sever", 0.12, -7.0, 1.1); S_.play("kiai", -6)
					3: S_.big("mega", -1, 1.05, 0.3); S_.play("crit", -1, 0.7); S_.soon("sever", 0.12, -4.0, 0.95); S_.play("yell", -6)
				X.glint(p, [0.8, 1.1, 1.5, 2.1][k], [2, 0, 0, 0][k], [0.12, 0.14, 0.17, 0.2][k]); B.sparks(p, e.d, [8, 14, 26, 40][k], [15, 18, 23, 27][k], PALE if k == 0 else GOLD); K.debris(p, [1, 2, 6, 9][k], 9.0 + 2.0 * k, Color("F6F4FF"), 0.2, e.d, 0.16 + 0.03 * k)      # rags of him
				if k >= 1: B.ring(p, [0.0, 2.2, 3.8, 5.4][k], PALE if k == 1 else GOLD, 0.26 + 0.05 * k, 0.12)
				if k >= 2: for i in 5: X.put(1, Vector3(p.x + e.d.x * i * 0.9, h_floor(p) + 0.3, -0.6), 0.9, 0.55, 0.03 * i, 0.4)
				if k == 3: sheet.impact(0.07)
			if e.get("flash", false): B.arc(e.p, e.d, 2.6 if e.gold else 2.2, Color(2.0, 1.5, 0.6) if e.gold else Color(1.4, 1.9, 2.0), {"span": 2.8, "life": 0.15, "still": true, "flip": e.n % 2 == 0, "thick": 0.42})
			if e.gold: learn("f_gold"); last_gold = 0.0; S_.play("gold", -9, 0.9 + 0.04 * mini(e.n, 14))
			if e.n in [10, 20, 30, 40, 50]: S_.play("unbound", -5, 0.9 + 0.012 * e.n); S_.play("yell", -9); B.ring(p, 6.0, GOLD, 0.4, 0.14); m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "%d IN A ROW" % e.n, GOLD, 44)
		"guarded":
			up_n = up_n + 1 if guards_t < 3.0 else 1; guards_t = 0.0; if up_n >= 3: learn("d_up")
			P.him.block(e.d); S_.play("clang", -5, 1.05 + 0.1 * e.n); S_.play("steel", -7, 0.9); m.stop = maxf(m.stop, 0.055); m.shake(0.26, -e.d * 0.35); B.sparks(p, -e.d, 12, 15, Color("FFE0B0")); X.glint(p, 1.0, 0, 0.12); m.buzz(12)
		# --- his body (sim/blade.gd): what he is about to do has a pose, a colour and a sound of its own
		"tell":
			X.glint(p + Vector2(0.9 * s.him.face, 1.5), 0.9 if not e.red else 1.6, 1 if e.red else 0, 0.30); if e.red: S_.play("cut_tell", 0, 0.62); S_.play("growl", -7, 1.1); S_.soon("riser", 0.0, -9.0, 1.6 / maxf(0.5, e["for"]))
			else: S_.play("glint", -3, 1.15 if e.n > 1 else 0.95); S_.play("snip", -8, 1.1); if randf() < 0.3: S_.play("sever", -9)
		"stroke":
			var K_: String = e.k; P.him.cut() if K_ in ["drop", "great"] else null; S_.play("cut", -4 if not e.last else -1, 0.95 + 0.1 * e.i); S_.play("swing", -5, 0.8)
			match K_:
				"snip", "riposte": B.arc(p, Vector2(e.d, 0.05), e.reach, Color(2.0, 0.45, 0.55), {"span": 2.6 if not e.last else 3.1, "life": 0.17, "flip": e.i % 2 == 1, "thick": 0.44 if not e.last else 0.62})
				"rise": B.arc(p + Vector2(0, 1.0), Vector2(0.15 * e.d, 1), 2.6, Color(2.0, 0.45, 0.55), {"span": 2.6, "life": 0.22, "thick": 0.5})
				"lunge": P.slash_(p, p + Vector2(e.d * 11.0, 0)); S_.play("dash", -2, 0.9); B.dust(p - Vector2(0, 0.6), 6, 6.0, 0.6, Color(0.85, 0.85, 1.0, 0.4))
				"throw": S_.play("whirl", -1, 1.2)
				"drop", "great": var gy := h_floor(p); var c := Vector2(p.x, gy); S_.big("smash", 0, 0.9, 0.3); S_.play("crumble", -6, 1.1); m.shake(0.8); m.buzz(40); X.boom(c + Vector2(0, 0.4), 2.0 if K_ == "drop" else 2.8, 0.7); B.ring(c + Vector2(0, 0.5), 4.0 if K_ == "drop" else 6.0, RED, 0.35, 0.16); K.debris(c, 12, 14, Color("D8D4F4"), 0.3, Vector2.UP, 0.34); B.dust(c, 10, 9.0, 0.9, Color(0.85, 0.85, 1.0, 0.45)); if K_ == "great": for z in [-1.0, 1.0]: B.arc(p, Vector2(z, 0.2), 5.2, Color(2.0, 0.40, 0.5), {"span": 3.0, "life": 0.24, "thick": 0.8, "flip": z < 0.0})
		"met":      # blade on needle, and he is thrown out of his rhythm
			learn("d_meet"); S_.play("parry", 0, 0.92 + 0.10 * mini(e.n, 5)); S_.play("steel", 0, 0.95 + 0.08 * e.n); if e.last: S_.big("steel", 1, 0.8, 0.2); S_.play("kiai", -4); S_.soon("sever", 0.1, -6.0, 1.15)
			P.him.hurt_(1 if not e.last else 2, e.d); m.stop = maxf(m.stop, 0.10 if not e.last else 0.15); m.slow = minf(m.slow, 0.7 if not e.last else 0.45); m.shake(0.40 if not e.last else 0.65, -e.d * 0.3); X.glint(p, 1.3 if not e.last else 1.9, 0, 0.15); B.sparks(p, Vector2(0, 0.4), 24, 20, GOLD); B.ring(p, 3.0 if not e.last else 5.0, PALE, 0.28, 0.11); m.buzz(22 if not e.last else 38); punch = maxf(punch, 0.5); if e.last and m.prefs.known.get("d_meet", 0) >= 8: m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "TURNED ASIDE", GOLD, 40)      # one word at a time: while he still learns, the button speaks
		"stopped": S_.big("smash", 0, 1.05); S_.play("sever", -3, 1.2); m.stop = maxf(m.stop, 0.15); m.shake(0.7, e.d * 0.5); m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "STOPPED HIM", GOLD, 46); m.buzz(40)
		"broken":
			S_.fresh(); S_.big("mega", 1, 0.9, 0.5); S_.play("break", -2, 0.8); S_.soon("sever", 0.16, -2.0, 0.85); S_.soon("riser", 0.25, -7.0, 1.3); P.him.hurt_(3, Vector2(-s.him.face, 0.2)); m.stop = maxf(m.stop, 0.23); m.slow = minf(m.slow, 0.35); m.shake(0.8); sheet.impact(0.08); punch = 1.0; X.glint(p, 2.2, 0, 0.2); B.sparks(p, Vector2.ZERO, 36, 22, GOLD); B.ring(p, 6.0, GOLD, 0.4, 0.14); m.buzz(55); if m.prefs.known.get("d_rain", 0) >= 8: m.hud.pop(Vector3(p.x, p.y + 2.6, 1), "ON HIS KNEES", GOLD, 52)
		"half": S_.play("whirl", 0, 0.9)
		"caught": S_.play("steel", -9, 1.2)
		"sent_back":
			learn("d_meet"); S_.play("parry", 1, 1.1); S_.play("steel", 0, 1.1); S_.soon("crit", 0.09, -1.0, 0.8); S_.soon("sever", 0.14, -4.0, 1.1); P.streak(e.p, e.to, true); P.him.hurt_(2, e.d); m.stop = maxf(m.stop, 0.12); m.slow = minf(m.slow, 0.5); m.shake(0.6); X.glint(p, 2.4, 0, 0.17); X.glint(e.to, 2.4, 0, 0.2); B.sparks(e.to, e.d, 26, 22, GOLD); m.hud.pop(Vector3(e.to.x, e.to.y + 2.4, 1), "SENT BACK", GOLD, 46); m.buzz(36)
		"hop": S_.play("whirl", -11, 1.4); B.dust(p - Vector2(0, 0.7), 3, 4.0, 0.5, Color(0.85, 0.85, 1.0, 0.35))
		"cut_you": S_.play("cut", 0, 0.8); S_.play("hurt", -3); sheet.cut(m.cam, p, Vector2(e.d.x, 0.5).normalized(), 0.03, 0.25); B.arc(p, Vector2(e.d.x, 0.2), 1.6, Color(2.0, 0.4, 0.5), {"span": 2.4, "life": 0.15, "still": true, "thick": 0.4})
		"whiff": S_.play("swing", -5, 1.0)
		"glass": S_.play("break", -1, 0.9); S_.play("smash", -6, 1.2); K.debris(p, 10, 15, Color("C8C0F0"), 0.6, Vector2.ZERO, 0.34); m.shake(0.5)
		"hoop": learn("d_hoop"); P.deep.kick = 1.0; S_.play("catch", -4, 1.0 + 0.06 * mini(e.n, 10)); S_.play("pass", -6, 1.3); B.ring(p, 3.4, CYAN, 0.3, 0.12); m.buzz(10); if e.n in [5, 10, 15, 20]: m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "%d RINGS" % e.n, CYAN, 42)
		"roll": learn("d_roll"); S_.play("dash", -3, 1.1); S_.play("whirl", -8, 1.2); P.streak(e.p, e.p + e.d * 6.0, false)
		"leap": S_.play("unbound", -1, 0.9); S_.play("riser", -5, 1.45); S_.play("yell", -7); S_.soon("roar_big", 0.25, -7.0, 1.2); m.slow = minf(m.slow, 0.8); B.ring(m.pl.p, 4.0, CYAN, 0.4, 0.12)
		"eye":
			P.deep.struck_t = 0.0; S_.big("mega", 2, 0.85, 0.9); S_.play("crit", 0, 0.7); S_.play("rip", -2, 0.8); S_.soon("roar_big", 0.18, 1.0, 1.0 - 0.06 * e.n); S_.soon("crumble", 0.6, -3.0, 0.8); m.stop = maxf(m.stop, 0.17); m.shake(1.0); sheet.impact(0.10); sheet.cut(m.cam, p, e.d, 0.05, 0.4); m.buzz(75); B.ring(p, 9.0, CYAN, 0.5, 0.14); B.sparks(p, Vector2.ZERO, 40, 28, RED); if e.n < 3: roll("eye", {"f": 1.0 if e.n == 1 else -1.0}); sheet.say(["ONE EYE", "TWO EYES"][e.n - 1], CYAN, 0.9, 0.24)
		"flick": S_.big("mega", -1, 0.9); S_.play("growl", -2); m.shake(1.0); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "TOO LATE", RED, 44); m.buzz(40)
		"blade": S_.play("stamp", -3, 1.1); S_.play("land", -1, 0.8); m.shake(0.6); B.dust(p - Vector2(0, 0.7), 6, 5.0, 0.8, Color(0.1, 0.1, 0.16, 0.4)); if e.n == 1: learn("d_road")
		"away": S_.play("whirl", -7, 1.5); X.glint(e.to, 1.6, 1, 0.22)
		"open": S_.play("glint", -7, 1.2)
		"begin":
			S_.play("snip", -7, 1.05); if randf() < 0.35: S_.play("sever", -9)
			X.glint(p + Vector2(0, 0.6), 1.8, 1, 0.35); if e.k == "comb" and s.at < 2: sheet.say("HUNDRED CUTS", RED, 0.85, 0.36)
		"cut_tell": S_.play("cut_tell", -5, 0.95 + randf() * 0.2)
		"cut":
			var near := smoothstep(9.0, 1.0, e.near); S_.play("cut", -6 + 5 * near, 0.92 + randf() * 0.16); if near > 0.6: S_.play("pass", -7, 1.2)
			P.slash(e.p, e.d); P.him.cut(); if s.deep.on: P.deep.cut(2, e.d)
			m.shake(0.10 + 0.2 * near); if near > 0.55 or not s.deep.on: sheet.cut(m.cam, e.p, e.d, 0.016 + 0.022 * near); m.shake(0.16 + 0.24 * near)
			if s.at == 0: var n: int = P.cut_city(e.p, e.d, 2); if n > 0: S_.soon("crumble", 0.25, -12.0, 0.9 + randf() * 0.3)
			var q := m.pl.p.x as float; var fy: float = w.floor_under(q, m.pl.p.y) if not s.deep.on else -99.0; if absf(e.d.y) > 0.2 and fy > -50.0: var x: float = e.p.x + e.d.x / e.d.y * (fy - e.p.y); B.sparks(Vector2(x, fy + 0.1), Vector2.UP, 14, 15, Color("FF8090")); K.debris(Vector2(x, fy), 3, 8, Color("E8E4F8"), 0.2, Vector2.UP, 0.22)
		"threaded":
			learn("d_cut" if not s.deep.on else "d_fly"); S_.play("snap", -3, 1.2); S_.play("slow_in", -3, 1.1); S_.soon("kiai", 0.08, -6.0); m.slow = minf(m.slow, 0.45); if not s.deep.on and dodge_t > 4.0 and shot.is_empty(): dodge_t = 0.0; roll("dodge", {"f": m.pl.face})
			m.stop = maxf(m.stop, 0.05); B.ring(p, 3.0, CYAN, 0.3, 0.12); P.streak(e.p, e.to, false); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "THREADED", CYAN, 42); m.buzz(20)
		"slip":
			if e.why == "blade": learn("d_meet")
			S_.play("slow_in", -3, 1.2); S_.play("dash", -3); m.slow = minf(m.slow, 0.5); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "SLIPPED", CYAN, 40)
		"rush": S_.play("charge", -1, 1.0 / maxf(0.5, e["for"])); S_.play("sever", -4); X.glint(p, 2.2, 1, 0.4)
		"clash": learn("d_rush"); S_.big("steel", 1, 0.9, 0.3); S_.play("heavy", -4); S_.play("kiai", -4); m.stop = maxf(m.stop, 0.12); m.shake(0.7); sheet.impact(0.075); P.pulse = 1.0; P.hit_at = Vector3(p.x, p.y, 0); X.glint(p, 3.2, 0, 0.2); B.sparks(p, Vector2.ZERO, 26, 20, GOLD); m.buzz(35)
		"beat":
			P.pulse = 1.0; P.hit_at = Vector3(p.x, p.y, 0); 
			if e.met:
				learn("d_clash"); S_.play("steel", -1, 0.95 + 0.08 * e.n); S_.play("strike", -7, 0.9 + 0.06 * e.n); if e.n < e.of: S_.play("whirl", -8, 1.0 + 0.1 * e.n)
				m.stop = maxf(m.stop, 0.075); m.shake(0.45); X.glint(p, 2.2, 0, 0.16); B.sparks(p, Vector2.ZERO, 20, 19, GOLD); B.ring(p, 4.0, PALE, 0.25, 0.10); m.buzz(18)
			else: S_.play("clang", -3, 0.8); m.shake(0.3); m.hud.pop(Vector3(p.x, p.y + 2.2, 1), "ON THE RING", RED, 36)
		"clash_won":
			S_.big("mega", 1, 1.05, 0.5); S_.play("yell", -4); S_.soon("crumble", 0.28, -4.0); S_.soon("smash", 0.4, -5.0, 0.85); m.stop = maxf(m.stop, 0.12); m.slow = minf(m.slow, 0.35); if not s.deep.on: roll("won", {"d": e.d}); if s.at == 0: P.cut_city(e.p + e.d * 6.0, Vector2(e.d.x, 0.4).normalized(), 5)
			m.shake(1.0); sheet.impact(0.08); X.glint(p, 2.0, 0, 0.18); P.streak(e.p, e.to, true); B.sparks(p, e.d, 40, 26, GOLD); B.ring(p, 6.0, GOLD, 0.4, 0.14); m.buzz(60); m.fling_t = 0.6
			for i in 5: var q: Vector2 = e.p.lerp(e.to, i / 4.0); X.put(1, Vector3(q.x, q.y, -2.5), 1.5, 0.8, 0.05 * i, 1.0); K.debris(q, 3, 10, Color("D8D4F4"), 0.4, e.d, 0.3)
		"clash_lost": S_.big("heavy", 0, 0.8); S_.play("cut", -2, 0.8); m.shake(0.9); sheet.cut(m.cam, p, Vector2(0.3, 1).normalized(), 0.05, 0.4); P.slash(p, Vector2(0.3, 1).normalized())
		"knot_full": S_.play("unbound", -3, 1.15); B.ring(p, 3.4, CYAN, 0.4, 0.10); m.hud.pop(Vector3(p.x, p.y + 2.6, 1), "HOLD THREAD", CYAN, 44)
		"knot": sheet.say("THE KNOT", CYAN, 0.95, 0.36); S_.play("riser", -1, 1.75); S_.play("weave", -6, 0.8); m.shake(0.4); m.slow = minf(m.slow, 0.8)
		"knot_go": S_.play("sling", 1, 0.8); S_.play("yell", -4); S_.quiet(0.0); m.shake(0.5); P.streak(e.p, e.to, false); m.stop = maxf(m.stop, 0.05)
		"knot_hit":
			S_.big("mega", 2, 0.9, 0.7); S_.play("blast", -3, 0.8); S_.soon("crumble", 0.35, -3.0, 0.85); S_.soon("sever", 0.2, -5.0, 1.1); if not s.deep.on: roll("burst", {"p": e.p, "f": signf(e.d.x) if absf(e.d.x) > 0.1 else 1.0}); if s.at == 0: P.cut_city(e.p, Vector2(1, 0.25).normalized(), 5)
			m.stop = maxf(m.stop, 0.16); m.slow = minf(m.slow, 0.3); m.shake(1.0); sheet.impact(0.10, Color(0.0, 0.02, 0.10), Color(0.75, 1.0, 1.0)); m.buzz(70); P.hit_at = Vector3(p.x, p.y, 0); P.pulse = 1.0; B.ring(p, 9.0, CYAN, 0.55, 0.10)
			B.sparks(p, Vector2.ZERO, 44, 26, CYAN); for i in 4: X.put(1, Vector3(p.x + randf() * 8 - 4, p.y + randf() * 6 - 3, -2.6), 2.0, 1.0, 0.04 * i, 1.0)
			for i in 6: K.debris(p, 3, 14, [Color("D8D4F4"), Color("2B62C8"), Color("E8B84A")][i % 3], 0.6, e.d.rotated(i - 3.0), 0.34)
		"chain_end": if e.n >= 8: m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "%d BLOWS" % e.n, PALE, 34)
		"split": P.split(e); S_.play("crumble", -4, 1.1); m.shake(0.5); for i in 3: B.dust(p + Vector2(i * 2 - 2, 0), 3, 4.0, 0.7, Color(0.8, 0.8, 1.0, 0.4))
		"piece": P.piece_back(e.i); S_.play("stamp", -10, 1.2)
		"trade":      # blow for blow, on the way down
			S_.play("steel" if e.n % 2 else "crit", 0, 0.9 + 0.08 * e.n); S_.play("kiai" if e.n % 2 else "sever", -5); m.stop = maxf(m.stop, 0.05); m.shake(0.55); X.glint(p, 2.0, 0, 0.16); B.sparks(p, e.d, 22, 20, GOLD); B.ring(p, 3.6, PALE, 0.25, 0.1); P.streak(m.pl.p, s.him.p, e.n % 2 == 0); m.buzz(22); K.debris(p, 4, 12, Color("D8D4F4"), 0.3, Vector2.UP, 0.3)
		"rain_go": learn("d_rain"); S_.big("sling", 1, 1.0, 0.25); S_.play("riser", -5, 1.2); S_.play("yell", -5); sheet.say("NEEDLE RAIN", CYAN, 1.0, 0.24); P.streak(e.p, e.to, true); m.shake(0.4); roll("rain")
		"rain":
			S_.play("crit" if e.n % 3 == 0 else "strike", -3, 0.92 + 0.055 * e.n); S_.play("strike_go", -6, 1.0 + 0.05 * e.n); if e.n in [2, 5, 8]: S_.play("kiai", -5, 1.0 + 0.03 * e.n)
			m.stop = maxf(m.stop, 0.03); m.shake(0.28 + 0.03 * e.n, e.d * 0.3); m.buzz(10); P.streak(e.from, e.to, e.n % 2 == 0); var mid: Vector2 = e.p + Vector2(0, 0.9); B.arc(mid, e.d, 2.8, Color(1.4, 1.9, 2.0) if e.n % 2 else Color(2.0, 1.5, 0.6), {"span": 3.0, "life": 0.16, "still": true, "flip": e.n % 2 == 0, "thick": 0.45}); B.sparks(mid, e.d, 12, 20, GOLD if e.n % 2 else PALE); X.glint(mid, 0.9, 0 if e.n % 2 else 2, 0.12); if m.weaver.get("ghosts"): m.weaver.ghosts.leave(CYAN, 0.5, 0.0)
			if e.n == 8: S_.play("hush", -2, 1.7); S_.quiet(0.2)
			if s.at == 0 and e.n in [3, 6]: P.cut_city(e.p, Vector2.from_angle(0.5 * e.n), 2)
			if e.chain in [20, 30, 40, 50]: m.hud.pop(Vector3(p.x, p.y + 3.4, 1), "%d IN A ROW" % e.chain, GOLD, 44)
		"rain_end":
			S_.big("mega", 2 if e.good else -3, 0.95 if e.good else 1.15, 0.7); S_.soon("sever", 0.15, -4.0, 1.1); m.stop = maxf(m.stop, 0.15 if e.good else 0.08); m.shake(1.0 if e.good else 0.6); P.streak(e.p, e.to, true); B.sparks(e.p, e.d, 46, 28, GOLD if e.good else CYAN); B.ring(e.p, 8.0 if e.good else 5.0, GOLD if e.good else CYAN, 0.5, 0.14); m.buzz(75 if e.good else 35)
			if e.good: S_.play("yell", -3); sheet.impact(0.08); X.glint(e.p, 3.0, 0, 0.2); m.hud.pop(Vector3(p.x, p.y + 2.6, 1), "DRIVEN IN", GOLD, 52); S_.soon("crumble", 0.3, -3.0); if s.at == 0: P.cut_city(e.p + e.d * 4.0, Vector2(1, -0.6 * signf(e.d.x)).normalized(), 6)
			if not s.deep.on:
				roll("drop", {"d": e.d}); for i in 5: var q: Vector2 = e.p.lerp(e.to, i / 5.0); X.put(1, Vector3(q.x, q.y, -2.4), 1.4 + 0.2 * i, 0.9, 0.05 * i, 1.0); K.debris(q, 4, 12, Color("D8D4F4"), 0.4, e.d, 0.32)
			else: shot = {}; P.deep.cut(3, e.d); de = Vector3(p.x, p.y + 1.6, 14.0); dto = Vector3(p.x, p.y + 0.5, -26.0)      # straight back behind him
		"tower": P.throw_tower(e); S_.play("tear", -3, 1.2); S_.soon("riser", 0.05, -6.0, 1.9 / maxf(0.6, e["for"])); if tower_n < 3: tower_n += 1; m.hud.pop(Vector3(e.p.x, minf(e.p.y + 5.0, m.pl.p.y + 6.0), 1), "HE THROWS A TOWER", RED, 46)
		"turn": S_.fresh(); S_.play("snip", -2, 0.8); m.slow = minf(m.slow, 0.5); m.shake(0.5); m.hud.word_t = 9.0
		"moved":
			P.flash = 1.0; P.fresh_place(); sheet.cuts.clear(); sheet.impact(0.07); S_.big("world", 1, 0.95, 0.8) if s.at != 1 else S_.big("rip", 1, 0.9, 0.4); m.shake(0.9); m.cp = _want_now(); m.weaver.near = 0.0; if s.at == 2: P.deep.yaw = 1.0
			if s.at == 4: sheet.gap = 0.0; sheet.cut(m.cam, Vector2(620, 6), Vector2(0.243, 0.970), 0.10, 0.6); P.slash(Vector2(620, 6), Vector2(0.243, 0.970), true)
		"place": m.hud.word_t = 9.0; sheet.say(e.name, CYAN if e.i == 4 else RED, 1.0) if e.i == 1 else null; if e.i == 1: S_.play("whirl", -2, 0.6)
		"pull_tell": S_.play("cut_tell", 1, 0.7); S_.play("creak", -3, 1.2)
		"pull": S_.play("rip", -5, 1.15); m.shake(0.6, Vector2(0.5, 0)); m.buzz(20)
		"torn": S_.big("rip", 1, 0.8); m.shake(0.8); m.hud.pop(Vector3(620, 9, 1), "TORN", RED, 54)
		"stitch": learn("d_sew"); S_.play("stitch", 0, 0.8 + 0.06 * e.n); S_.play("strike", -12, 0.8 + 0.06 * e.n); m.shake(0.12); m.buzz(10)
		"whole_": S_.big("weave", 2, 0.95, 0.5); S_.play("gold", -3, 0.8); S_.soon("riser", 0.35, -4.0, 1.2); sheet.impact(0.07, Color(0.0, 0.03, 0.12), Color(0.72, 1.0, 1.0)); m.shake(0.6); B.ring(p, 6.0, CYAN, 0.6, 0.12); m.slow = minf(m.slow, 0.5)
		"toss": S_.play("sling", -4, 1.1); B.ring(p, 3.0, CYAN, 0.3, 0.10); B.sparks(p, Vector2.UP, 16, 15, CYAN); m.shake(0.3)
		"free":
			S_.big("world", 4, 1.0, 1.2); S_.play("mega", 2, 0.75); S_.play("weave", 0, 0.8); S_.play("yell", -1, 0.95); S_.soon("crumble", 0.5, -1.0, 0.75); S_.soon("boom", 0.9, -2.0, 0.8); m.stop = maxf(m.stop, 0.22); m.shake(1.0); sheet.impact(0.14); P.free_t = 0.0; P.pulse = 1.0; m.buzz(80); m.new_best = false; roll("free"); won(); B.sparks(p, e.get("d", Vector2.RIGHT), 60, 28, GOLD); X.glint(p, 1.5, 0, 0.3)
		_: return false
	return true
func _want_now() -> Vector3: return eye(tan(deg_to_rad(18)), m.get_viewport().get_visible_rect().size.aspect())
func won() -> void:
	m.place.deep.leave(m.weaver)
	m.mode = "win"; m.win_t = -7.4; m.final_t = 0.0; end_t = 0.0; m.prefs.duel = maxi(m.prefs.duel, 2); m.prefs.far_duel = 0; m.prefs.duel_chain = maxi(m.prefs.duel_chain, s.best_chain); var b: float = m.best(); m.new_best = m.from == 0 and not m.eased and (b <= 0 or m.clock < b); if m.new_best: m.prefs.times[m._race_of()] = m.clock
	m.prefs.write()
func win_words() -> Array: return ["NOTHING IS CUT", "%d IN A ROW   %d CLASHES" % [s.best_chain, s.clashes]]
var kept_ := []; var pass_ := 0.0; var next_ := 30.0
func behind(n: int) -> Vector2:
	n = clampi(n, 0, 7); if kept_.is_empty(): kept_ = [s.at, s.him.p, s.him.st, s.him.hp]
	var a_: int = [0, 1, 2, 4, 0, 3, 2, 0][n]; var c := Vector2([44, 232, 1000, 620, 18, 1400, 1000, 6][n], 60.0 if a_ in [2, 3] else 8.0); s.at = a_; s.deep.enter(a_); m.place.weave = 1.0; m.cam.position = Vector3(c.x, c.y, 32); if s.deep.on: m.place.deep.tick(0.01, m.cam.position); m.place.deep.show_all(c, a_ == 3)
	m.place.show_all(c, n); if sheet.cuts.is_empty(): sheet.cuts.push_front([Vector2(0, 1), 0.0, 0.03, 0.05, 9.0]); sheet.say("THE LAST CUT", RED, 9.0)
	if n == 7: s.at = kept_[0]; s.deep.enter(s.at); s.him.p = kept_[1]; s.him.st = kept_[2]; s.him.hp = kept_[3]; kept_ = []; m.place.fresh(); sheet.clear(); m.place.deep.tick(0.01, m.cam.position)
	return c
var dodge_t := 9.0; var tower_n := 0; var beat_t := 0.0
func breathe(dt: float) -> void:
	_acts(); if dt <= 0: return
	dodge_t += dt; m.sfx.level("storm", (0.45 + 0.35 * clampf(s.deep.boost / 40.0, 0, 1) + (0.3 if s.f else 0.0)) if s.deep.on and s.deep.k == "fly" and not s.over else 0.0, dt, 0.9 + 0.006 * s.deep.boost)
	if m.pl.hearts == 1 and not m.pl.dead and not s.over and m.mode == "play" and m.intro <= 0.0: beat_t -= dt; if beat_t <= 0.0: beat_t = 0.95; m.sfx.play("heart", 2, 1.0, 0.0)      # the last one: his own heart
	if s.deep.on and s.deep.k == "fly": pass_ += s.deep.speed * dt
	if pass_ > next_: pass_ = 0.0; next_ = 26.0 + randf() * 26.0; m.sfx.play("pass", -8, 0.8 + 0.4 * randf(), 0.1)      # a tower goes by
	var B = m.bits; var c: Vector3 = m.cam.position
	if s.at == 0 and randf() < 0.5: B.put("spark", Vector2(c.x + randf() * 56 - 26, c.y + randf() * 26 - 14), Vector2(-1.2, 0.5 + randf()), 2.2, 0.055, [Color("FF5A70"), Color("D8E4FF"), Color("8FE8FF")][randi() % 3], -0.2, 0.1, -3.0 + randf() * 5)
	elif s.at == 1: B.put("spark", Vector2(c.x + randf() * 60 - 30, c.y - 16), Vector2(0, 38 + randf() * 14), 0.9, 0.05, Color("D8E4FF"), 0, 0.0, -4.0 + randf() * 6)
	elif s.at == 4 and randf() < 0.6: var x := c.x + randf() * 56 - 28; var his: bool = x > m.place.border(); B.put("spark", Vector2(x, c.y + randf() * 20 - 12), Vector2(0, 1.5 + randf()) if his else Vector2(randf() - 0.5, 0.6), 1.8, 0.06, RED if his else CYAN, -0.2, 0.1, -3.0 + randf() * 5)
