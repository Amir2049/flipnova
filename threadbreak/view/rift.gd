extends "res://view/war.gd"
# THE DUEL as main.gd plays it: stage, eye, film shots, the picture that is cut (view/slice.gd), names of techniques, sounds. Rules: sim/duel.gd, picture: view/rift_place.gd, design: docs/2026-12-29-sever.md, docs/2026-12-29-third-side.md
const RiftPlace := preload("res://view/rift_place.gd"); const PilotD := preload("res://sim/pilot_duel.gd"); const Slice := preload("res://view/slice.gd")
var sheet: CanvasLayer; var near_k := 0.0; var lean_ := 0.0; var pop_t := 9.0; var clash_pop := []; var hum_t := 0.0
func _init() -> void:
	KEY = "duel"; INTRO = 10.4; WHY = {"cut": "LEAVE THE RED LINE", "rush": "HIT WHEN THE RING CLOSES", "clash": "ONE HIT FOR EACH RING", "flick": "HIT AS THE RING CLOSES", "torn": "LET GO WHEN HE PULLS", "sea": "STAY ON THE ROOFS"}
	HINT = {"d_open": ["THE RING IS BLUE: HIT", "%hit: you fly to him", "HIT: you fly to him", "X / square: you fly to him"], "d_cut": ["GET OFF THE RED LINE", "or DASH through it with %dash", "or DASH through it", "or dash through it: R1"], "d_rush": ["HIT WHEN THE RING CLOSES", "%hit once, just as it reaches him", "HIT once, just as it reaches him", "X / square once, just as it reaches him"], "d_fly": ["FLY OUT OF THE RED", "Stick to fly, %dash rolls through", "Stick to fly, DASH rolls through", "Stick to fly, R1 rolls through"], "d_road": ["JUMP THE LOW, GO ROUND THE TALL", "%jump over it, %dash goes through it", "JUMP over it, DASH goes through it", "Cross / A, and R1 goes through"], "d_sew": ["HOLD THREAD TO SEW. LET GO WHEN HE PULLS", "Hold %thread", "Hold THREAD", "Hold R2"]}
func stand_in(pl, dt: float):
	if s.deep.on: return m.place.deep.turn(m.weaver, pl, dt)
	m.place.deep.leave(m.weaver); return pl
func new_place(): return RiftPlace.new()
func far() -> int: return m.prefs.far_duel
func reach(k: int) -> void: m.prefs.far_duel = maxi(m.prefs.far_duel, k)
func can_reach(k: int) -> bool: return s.reached(k, m.pl)
func setup(main) -> void:
	m = main; w = m.w; s = w.sky; pilot = PilotD.new(); pilot.w = w; pilot.pl = m.pl; pilot.react = float(m._arg("--late=", "0.05")); pilot.sloppy = int(m._arg("--sloppy=", "0")); m.place.link(m.bits, m.prefs); m.place.him.grain_ = m.place.grain; sheet = Slice.new(); m.place.add_child(sheet); sheet.setup(m.prefs)
func fresh() -> void: end_t = -1.0; free_ = false; shot = {}; blend = 0.0; chain_pop = 9.0; near_k = 0.0; lean_ = 0.0; m.place.fresh(); m.place.show_ = {}; sheet.clear(); s.quiet = m.mode == "title" or m.intro > 0.0; if m._arg("--hp=", "") != "": s.him.hp = float(m._arg("--hp=", ""))      # for pictures: the scene after the place comes soon
func done() -> void: m.place.show_ = {}; shot = {}; blend = 0.7; from_ = m.cam.transform; s.quiet = false; s.him.until = s.him.t + 1.1; m.place.moon_cut = 1.0
## the title: the two of them on the last roof, the cut moon between them
func poster() -> void:
	var pl = m.pl; pl.numb = false; pl.p = Vector2(9.6, 1.0); pl.prev = pl.p; pl.v = Vector2.ZERO; pl.ground = true; pl.face = 1.0; s.time += T.DT; s.quiet = true; s.him.p = Vector2(14.3, 5.0 + 0.25 * sin(s.time * 1.1)); s.him.face = -1.0; s.him.st = "drift"; s.him.hit_t = 9.0; m.place.moon_cut = 1.0; m.place.poster_ = true

# ------------------------------------------------------------------ the eye while he plays: both of them, always
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; if m.mode == "title": return Vector3(13.0, 6.0, 24.0)
	var q: Vector2 = s.him.p; if s.clash_t >= 0.0: q = s.clash_mid; p = q
	if s.ball_t >= 0.0 or s.knot_t >= 0.0: q = q.lerp(s.ball_p, 0.4)
	var c := p.lerp(q, 0.46); var need_x := absf(p.x - q.x) * 0.5 + 6.5; var need_y := absf(p.y - q.y) * 0.5 + 5.6; var z := clampf(maxf(need_x / (tn * asp), need_y / tn), 19.0 if s.chain > 1 or s.him.open_() else 23.0, 38.0)      # in a chain it comes nearer
	var y := c.y + 0.9; if s.at == 0: y = maxf(y, 4.4)
	if s.deep.on: return Vector3(s.deep.O.x, s.deep.O.y + 1.5, 10.5)
	if s.at == 4: return Vector3(620.0, 6.2, 30.0) if not s.over else _home(tn, asp)
	var h := z * tn; y = maxf(y, q.y + 3.4 - h); y = clampf(y, p.y + 3.4 - h, p.y - (4.6 if m.hud.touch else 2.8) + h); return Vector3(clampf(c.x, p.x + 4.0 - h * asp, p.x - 4.0 + h * asp), y, z)
func _home(_tn: float, _asp: float) -> Vector3: var p: Vector2 = m.pl.p; return Vector3(p.x + 4.5, p.y + 3.2, 25.0)
func open_eye() -> Vector3: return Vector3(5.0, 4.4, 24.0)

# ------------------------------------------------------------------ film
func filming() -> bool: return not shot.is_empty() or m.intro > 0 or not s.act.is_empty()
func film(cam: Camera3D, real: float) -> void:
	m.place.blasts.thin = 0.4 if m.level >= 3 else 1.0; chain_pop += real; last_gold += real; pop_t += real; if m.paused: return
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
			"launch":      # from below, he goes through the towers
				var L: Vector2 = shot.d; var u := t / 0.85; var q := Vector3(shot.p.x, shot.p.y, 0) + Vector3(L.x, L.y, 0) * 9.0 * u; _look(cam, Vector3(shot.p.x - L.x * (5.5 - 2.0 * u), shot.p.y - 1.7 + 1.2 * u, 9.5 + 3.0 * u), q + Vector3(L.x * 4.0, -0.4, -3.0 * u), -0.16 * L.x * (1.0 - u)); m.slow = minf(m.slow, 0.42 + 0.4 * u); if t > 0.85: shot = {}
			"eye":      # at the giant's face, then he is thrown back over the whole blade
				if t < 0.85: var u := t / 0.85; var f := Vector3(s.deep.O.x, s.deep.O.y + 8.5, -9.0); _look(cam, f + Vector3(17.0 - 3.0 * u, -1.0 + 1.0 * u, 23.0 - 3.0 * u), f + Vector3(1.0, 0.5, 0.0), 0.14 - 0.1 * u); cam.fov = 50.0; m.slow = minf(m.slow, 0.35)
				else: shot = {}; de = Vector3(p.x, p.y + 2.0, 15.0); dfov = 66.0
		if s.deep.on: blend = 0.0
		from_ = cam.transform; blend = 0.55 if shot.is_empty() and not s.deep.on else blend; return
	shot = {}; if s.deep.on: _deep_eye(cam, real, p, h); return
	# blade on needle: near, and leaning from beat to beat
	var on: bool = s.clash_t >= 0.0 and m.prefs.zooms; near_k = move_toward(near_k, 1.0 if on else 0.0, real * (5.0 if on else 2.6)); lean_ = lerpf(lean_, (1.0 if s.clash_i % 2 else -1.0) if on else 0.0, 1.0 - exp(-real * 6.0))
	if near_k > 0.0: var c := Vector3(s.clash_mid.x, s.clash_mid.y, 0); var k := smoothstep(0.0, 1.0, near_k); var o := cam.transform; _look(cam, c + Vector3(5.0 * lean_, 1.0, 15.0), c + Vector3(0, 0.1, 0), 0.10 * lean_); cam.transform = o.interpolate_with(cam.transform, k); from_ = cam.transform; return
	if blend > 0.0: blend = maxf(0.0, blend - real); var u := smoothstep(0.0, 1.0, blend / 0.6); cam.transform = play.interpolate_with(from_, u)
## behind him: it lags a little, rolls with him, and the faster it goes the wider it sees
var de := Vector3.ZERO; var dfov := 54.0; var droll := 0.0; var dto := Vector3.ZERO; var dt_ := 0.0
func _deep_eye(cam: Camera3D, real: float, p: Vector3, h: Vector3) -> void:
	var D = s.deep; var O := Vector3(D.O.x, D.O.y, 0); var clash: bool = s.clash_t >= 0.0; var zoom_: bool = m.prefs.zooms; dt_ += real; var goal: Vector3; var to: Vector3; var fov := 46.0
	if D.k == "fly":
		goal = Vector3(lerpf(O.x, p.x, 0.80), O.y + (p.y - O.y) * 0.74 + 1.3, 8.4); to = Vector3(lerpf(p.x, h.x, 0.42), lerpf(p.y, h.y, 0.42) + 0.5, -26.0); fov += 0.28 * D.boost + (15.0 if s.f != null and s.f and zoom_ else 0.0)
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
	S_.names.at = lerpf(S_.names.at, 0.72 if cam and m.intro <= 0.0 and s.act.is_empty() and m.pl.p.y > cam.position.y - 1.5 else 0.32, 1.0 if S_.names.t < 0.02 else 0.0); S_.tick(real)      # a name never over him: he is above, it is below
func _film_open(cam: Camera3D, t: float) -> void:
	var P = m.place; var p := Vector3(m.pl.p.x, m.pl.p.y, 0); var h := Vector3(s.him.p.x, s.him.p.y, 0)
	if t < 3.0: var u := t / 3.0; _look(cam, Vector3(44.0 - 14.0 * u, 18.0 - 7.0 * u, 30.0 - 6.0 * u), Vector3(30.0 - 9.0 * u, 16.0 - 8.0 * u, -14.0 + 10.0 * u), 0.05 - 0.05 * u)
	elif t < 5.1: var u := (t - 3.0) / 2.1; _look(cam, h + Vector3(-3.8 + 1.2 * u, -0.7 + 0.2 * u, 8.2 - 0.9 * u), h + Vector3(0.7, 1.15, 0.0), 0.05)
	elif t < 7.7: var u := (t - 5.1) / 2.6; _look(cam, Vector3(8.0 + 1.5 * u, 3.0, 25.0 + 3.0 * u), Vector3(17.0, 9.0, -10.0), -0.03)
	elif t < 9.2: var u := (t - 7.7) / 1.5; _look(cam, p + Vector3(2.9 - 0.5 * u, 0.1, 4.6), p + Vector3(-0.2, 0.45, 0.0), -0.06)
	else: var u := smoothstep(0.0, 1.0, (t - 9.2) / 1.2); _look(cam, (p + Vector3(-6.0, 1.0, 9.0)).lerp(Vector3(9.5, 4.4, 24.0), u), (p + Vector3(9.0, 4.0, 0)).lerp(Vector3(9.5, 4.4, 0.0), u)); P.show_["go"] = true
func intro(real: float) -> void:
	var P = m.place; s.quiet = true; var was: float = m.intro; m.intro = maxf(0.0, was - real)
	var at := func(q: float) -> bool: return was > INTRO - q and m.intro <= INTRO - q
	if at.call(0.05): P.moon_cut = 0.0; m.sfx.play("wind", -9, 0.6)
	if at.call(0.3): m.hud.tale("THE KING HAD ONE LAST HAND", 2.5)
	if at.call(3.0): P.him.snap = 0.0; m.sfx.play("snip", -3, 0.8)
	if at.call(3.15): m.hud.tale("SEVER. HE CUTS", 1.9)
	if at.call(5.55):      # one line, and the moon is in two
		var d := Vector2(0.85, 0.52); P.slash(Vector2(17, 9), d, true); P.cut_city(Vector2(17, 9), d, 5); P.moon_cut = 1.0; P.flash = 1.0; P.him.cut(); sheet.cut(m.cam, Vector2(17, 9), d, 0.075, 0.5); sheet.impact(0.07); m.sfx.play("cut", 0, 0.8); m.sfx.play("rip", -3, 0.8); m.shake(0.7); m.buzz(40)
	if at.call(5.95): m.sfx.play("tear", -4, 0.6); m.sfx.play("boom", -7, 0.6)
	if at.call(7.7): m.hud.tale("YOU BIND", 1.5); m.sfx.play("wind", -10, 0.9)
	if at.call(9.2): m.sfx.play("unbound", -4, 0.8)
	if m.intro <= 0: done()
## from one place to the next: s.act runs, nobody can be hurt
func _scene(cam: Camera3D, p: Vector3, h: Vector3) -> void:
	var t: float = s.act.t; var a := Vector3(s.act.a.x, s.act.a.y, 0); match s.act.k:
		"fall":
			if t < 1.25: var u := t / 1.25; _look(cam, a + Vector3(-5.5, 0.4, 7.5 + u), a + Vector3(9.0, 6.0 + 1.5 * u, -2.0), 0.06)
			elif not s.act.moved: var u := (t - 1.25) / 1.6; _look(cam, a + Vector3(3.0 + 3.0 * u, 8.0 + 2.0 * u, 34.0 + 5.0 * u), a + Vector3(7.0, 8.0 - 3.0 * u, -14.0), -0.05 * u)
			else: var u := clampf((t - 2.85) / 1.75, 0, 1); _look(cam, p + Vector3(-7.0 + 9.0 * u, 7.0 - 5.0 * u, 13.0 + 10.0 * u), p + Vector3(5.0, -4.0 + 4.0 * u, -4.0), 0.25 * (1.0 - u))
		"third":      # the picture was flat. He cuts it, and it turns
			cam.fov = 36.0; if t < 1.5: var u := t / 1.5; _look(cam, h + Vector3(-3.6 + 1.0 * u, -0.9, 8.0 - 1.0 * u), h + Vector3(0.5, 1.1, 0.0), 0.08 - 0.08 * u)
			elif not s.act.moved: var u := (t - 1.5) / 1.1; _look(cam, p + Vector3(1.6, 0.4, 12.5 - 2.5 * u), p + Vector3(1.6, 0.4, 0.0))
			else:
				var v := clampf((t - 2.6) / 3.6, 0, 1); var q := smoothstep(-0.10, 0.74, v); var ang := PI / 2 * (1.0 - q); var r := lerpf(9.0, 10.0, q); _look(cam, p + Vector3(sin(ang) * r, 0.5 + 1.1 * q, cos(ang) * r), p + Vector3(0, 0.5 * q, -2.0 - 24.0 * q * q), -0.25 * sin(v * PI)); cam.fov = lerpf(62.0, 54.0, q); dfov = cam.fov; dto = Vector3(p.x, p.y + 0.5, -26.0)
		"paper":      # white. Something small on a wide road. Then one looks up
			var O := Vector3(1400, 60, 0); if not s.act.moved: var u := clampf(t / 2.66, 0, 1); _look(cam, p + Vector3(1.8 - 1.0 * u, 0.6, 7.0 - 1.5 * u), h.lerp(p, 0.4) + Vector3(0, 0.6, -30.0), 0.2 * u); cam.fov = 56.0 + 36.0 * u * u * u
			else:
				var v := clampf((t - 2.66) / 4.74, 0, 1); var q := smoothstep(0.30, 0.80, v); _look(cam, O + Vector3(5.0 * (1.0 - q), 15.0 - 11.7 * q, 13.0 - 3.6 * q), O + Vector3(0, -1.0 + 5.2 * q, -3.0 - 23.0 * q)); cam.fov = lerpf(44.0, 49.0, q); dfov = cam.fov; dto = O + Vector3(0, 4.2, -26.0)
		"last":
			if not s.act.moved: var u := t / 2.75; var f := Vector3(1400, 68.5, -11.0); _look(cam, f + Vector3(24.0 - 6.0 * u, -8.0 + 3.0 * u, 34.0 + 10.0 * u), f + Vector3(0, -3.0, -4.0), 0.10 - 0.1 * u); cam.fov = 58.0
			else: var u := clampf((t - 2.75) / 2.2, 0, 1); cam.fov = 36.0; _look(cam, Vector3(613.0 + 7.0 * u, 3.0 + 3.2 * u, 20.0 + 10.0 * u), Vector3(620.0, 5.0 + 1.2 * u, 0.0))
var act_was := 0.0
func _acts() -> void:
	if s.act.is_empty(): act_was = 0.0; return
	var t: float = s.act.t; var P = m.place; var h: Vector2 = s.him.p
	var at := func(q: float) -> bool: return act_was < q and t >= q
	match s.act.k:
		"fall":
			if at.call(0.15): sheet.say("ONE CUT", RED, 1.0); m.sfx.play("snip", -5, 0.7)
			if at.call(0.6): m.sfx.play("hush", -3, 1.0)
			if at.call(1.25):
				var c: Vector2 = s.act.a + Vector2(10, 11); P.slash(c, Vector2(1, 0.05).normalized(), true); P.cut_city(c, Vector2(1, 0.05).normalized(), 99, true); P.him.cut(); P.flash = 1.0; sheet.impact(0.09); sheet.cut(m.cam, c, Vector2(1, 0.05).normalized(), 0.09, 0.7); m.sfx.play("cut", 1, 0.7); m.sfx.play("rip", -1, 0.6); m.shake(1.0); m.buzz(70)
			if at.call(1.55): m.sfx.play("tear", -1, 0.5); m.sfx.play("boom", -2, 0.5)
			if at.call(2.0): m.sfx.play("blast", -4, 0.5); m.shake(0.8)
		"third":
			if at.call(0.1): m.hud.tale("YOU THOUGHT THE WORLD WAS FLAT", 1.7); m.sfx.play("hush", -3, 0.6)
			if at.call(1.5): m.sfx.play("snip", -2, 0.6)
			if at.call(1.95): sheet.cut(m.cam, m.pl.p + Vector2(1.6, 0.4), Vector2(0.05, 1).normalized(), 0.16, 0.8); sheet.impact(0.07); m.sfx.play("cut", 1, 0.6); m.sfx.play("rip", -1, 0.6); m.shake(0.9); m.buzz(60)
			if at.call(3.4): m.sfx.play("wind", -2, 0.5); m.sfx.play("whirl", -4, 0.5)
			if at.call(4.3): sheet.say("THE THIRD SIDE", CYAN, 1.6, 0.30); m.sfx.play("boom", -4, 0.6)
		"paper":
			P.deep.flash = maxf(P.deep.flash, clampf((t - 1.7) / 0.9, 0, 1) if t < 2.7 else 0.0)
			if at.call(0.2): m.sfx.play("hush", -2, 0.5); m.sfx.play("wind", -2, 0.7)
			if at.call(3.2): m.hud.tale("BEHIND EVERY PICTURE THERE IS ONLY PAPER", 2.0)
			if at.call(5.3): m.hud.tale("SO HE DREW HIMSELF BIGGER", 1.9); m.sfx.play("growl", 0, 0.45); m.sfx.play("boom", -1, 0.4); m.shake(0.8); m.buzz(60)
		"last":
			if t < 2.75: P.deep.torn = clampf((t - 0.5) / 1.9, 0, 1)
			if at.call(0.05): m.sfx.play("rip", 0, 0.45); m.sfx.play("growl", -2, 0.6)
			if at.call(0.7): m.sfx.play("tear", 0, 0.45); m.sfx.play("rip", -3, 0.7); m.shake(0.8)
			if at.call(2.3): m.sfx.play("hush", -2, 1.0)
			if at.call(3.1): sheet.say("THE LAST CUT", RED, 1.5)
	act_was = t

# ------------------------------------------------------------------ what is said
func look() -> Dictionary:
	var k: Dictionary = m.prefs.known; var p: Vector2 = m.pl.p
	var n := func(a: String, c: int) -> bool: return k.get(a, 0) < c
	if not s.act.is_empty() or s.over: return {}
	if s.at == 4: return {"k": "hit", "say": "NOW", "at": s.him.p + Vector2(0, 2.0), "go": true} if s.whole_ else {"k": "thread", "say": "LET GO" if s.pull != "" else "HOLD", "at": Vector2(620, 11.5), "go": s.pull != ""} if n.call("d_sew", 3) or s.pull != "" else {}
	var D = s.deep; var h: Vector2 = m.place.seen(s.him.p); if D.k == "run": return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 2.6), "go": D.ring_() < D.M.eye[s.hard()]} if D.st == "leap" else {}
	if s.clash_t >= 0.0: return {"k": "hit", "say": "HIT", "at": s.clash_mid + Vector2(0, 3.0), "go": s.ring() < s.M.win[s.hard()]} if n.call("d_clash", 6) else {}
	if s.him.st == "rush": return {"k": "hit", "say": "HIT", "at": h + Vector2(0, -4.6 if not D.on else 3.2), "go": s.ring() < s.M.met[s.hard()]} if n.call("d_rush", 5) else {}
	if s.knot >= 100.0 and s.knot_t < 0.0 and s.ball_t < 0.0: return {"k": "thread", "say": "HOLD", "at": p + Vector2(0, 2.8), "go": true}
	if s.him.open_() and n.call("d_open", 5): return {"k": "hit", "say": "HIT", "at": h + Vector2(0, 2.0), "go": true}
	return {}
func hint() -> String:
	var k: Dictionary = m.prefs.known; if not s.act.is_empty() or s.over: return ""
	if s.at == 4: return "d_sew" if k.get("d_sew", 0) < 6 and not s.whole_ else ""
	if s.deep.k == "run": return "d_road" if s.deep.n == 0 and s.deep.st == "run" and s.deep.run < 100.0 and k.get("d_road", 0) < 4 else ""
	if s.deep.k == "fly" and not s.lines.is_empty() and k.get("d_fly", 0) < 4: return "d_fly"
	if s.him.st == "rush" and k.get("d_rush", 0) < 3: return "d_rush"
	if not s.lines.is_empty() and k.get("d_cut", 0) < 3: return "d_cut"
	return "d_open" if s.him.open_() and k.get("d_open", 0) < 3 else ""

# ------------------------------------------------------------------ what happens
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place; var X = P.blasts
	match e.type:
		"flash": S_.play("strike_go", -9, 1.25 if e.gold else 1.0); P.streak(e.p, e.to, e.gold); B.sparks(e.p, e.p - e.to, 6, 9, CYAN if not e.gold else GOLD)
		"strike":
			learn("d_open"); chain_pop = 0.0; var hard_: float = 1.0 if e.gold else 0.55; S_.play("strike", -4 if e.gold else -6, 0.94 + 0.02 * mini(e.n, 14)); m.stop = maxf(m.stop, 0.085 if e.gold else 0.05); m.shake(0.20 + 0.22 * hard_, e.d * (0.25 + 0.25 * hard_))
			B.arc(e.p, e.d, 2.6 if e.gold else 2.0, Color(2.0, 1.5, 0.6) if e.gold else Color(1.4, 1.9, 2.0), {"span": 2.8, "life": 0.15, "still": true, "flip": e.n % 2 == 0, "thick": 0.42}); B.sparks(e.p, e.d, 9, 17, GOLD if e.gold else PALE); X.glint(e.p, 1.5 if e.gold else 1.0, 0 if e.gold else 2, 0.13); m.buzz(16 if e.gold else 9); P.pulse = maxf(P.pulse, 0.5)
			if e.gold: learn("f_gold"); last_gold = 0.0; S_.play("gold", -9, 0.9 + 0.03 * mini(e.n, 14))
			if e.n in [10, 20, 30, 40]: m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "%d IN A ROW" % e.n, GOLD, 44)
		"guarded": S_.play("steel", -4, 1.05 + 0.1 * e.n); m.stop = maxf(m.stop, 0.055); m.shake(0.30, e.d * 0.3); B.sparks(p, e.d, 14, 17, GOLD); X.glint(p, 1.3, 0, 0.13); m.buzz(12)
		"broken": S_.play("smash", -2, 1.1); S_.play("steel", -3, 0.7); m.stop = maxf(m.stop, 0.12); m.slow = minf(m.slow, 0.5); m.shake(0.6); B.sparks(p, Vector2.ZERO, 26, 20, GOLD); m.hud.pop(Vector3(p.x, p.y + 2.2, 1), "WIDE OPEN", GOLD, 46); m.buzz(30)
		"launch":
			S_.play("blast", -2, 0.7); S_.play("strike", -1, 0.7); m.stop = maxf(m.stop, 0.10); m.shake(0.9, e.d); B.ring(p, 5.0, GOLD, 0.35, 0.14); B.sparks(p, e.d, 34, 26, GOLD); m.buzz(45); if not s.deep.on: roll("launch", {"p": e.p, "d": e.d}); P.streak(e.p, e.to, true); if s.at == 0: P.cut_city(e.p + e.d * 9.0, Vector2(e.d.x, 0.5).normalized(), 5); S_.play("boom", -7, 0.6)
			for i in 6: var q: Vector2 = e.p.lerp(e.to, i / 6.0); X.put(1, Vector3(q.x, q.y, -2.4), 1.3 + 0.2 * i, 0.9, 0.05 * i, 1.0); if not s.deep.on: K.debris(q, 3, 11, Color("D8D4F4"), 0.4, e.d, 0.3)
		"glass": S_.play("break", -3, 1.0); S_.play("smash", -7, 1.4); K.debris(p, 10, 15, Color("C8C0F0"), 0.6, Vector2.ZERO, 0.34); m.shake(0.5)
		"hoop": learn("d_hoop"); P.deep.kick = 1.0; S_.play("catch", -5, 1.0 + 0.06 * mini(e.n, 10)); S_.play("zip", -9, 1.2); B.ring(p, 3.4, CYAN, 0.3, 0.12); m.buzz(10); if e.n in [5, 10, 15, 20]: m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "%d RINGS" % e.n, CYAN, 42)
		"roll": learn("d_roll"); S_.play("dash", -5, 1.1); P.streak(e.p, e.p + e.d * 6.0, false)
		"leap": S_.play("unbound", -2, 0.8); S_.play("whirl", -5, 0.7); m.slow = minf(m.slow, 0.8); B.ring(m.pl.p, 4.0, CYAN, 0.4, 0.12)
		"eye":
			P.deep.struck_t = 0.0; S_.play("strike", 1, 0.55); S_.play("blast", 0, 0.45); S_.play("rip", -1, 0.5); S_.play("growl", -1, 0.7); m.stop = maxf(m.stop, 0.17); m.shake(1.0); sheet.impact(0.10); sheet.cut(m.cam, p, e.d, 0.05, 0.4); m.buzz(75); B.ring(p, 9.0, CYAN, 0.5, 0.14); B.sparks(p, Vector2.ZERO, 40, 28, RED); if e.n < 3: roll("eye"); sheet.say(["ONE EYE", "TWO EYES"][e.n - 1], CYAN, 0.9, 0.24)
		"flick": S_.play("heavy", 0, 0.6); m.shake(1.0); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "TOO LATE", RED, 44); m.buzz(40)
		"blade": S_.play("land", -1, 0.7); m.shake(0.6); B.dust(p - Vector2(0, 0.7), 6, 5.0, 0.8, Color(0.1, 0.1, 0.16, 0.4)); if e.n == 1: learn("d_road")
		"away": S_.play("dash", -10, 1.5); X.glint(e.to, 1.6, 1, 0.22)
		"open": S_.play("glint", -10, 1.4)
		"begin": S_.play("snip", -9, 1.1); X.glint(p + Vector2(0, 0.6), 1.8, 1, 0.35); if e.k == "comb" and s.at < 2: sheet.say("HUNDRED CUTS", RED, 0.85, 0.36)
		"cut_tell": S_.play("cut_tell", -9, 0.95 + randf() * 0.2)
		"cut":
			var near := smoothstep(9.0, 1.0, e.near); S_.play("cut", -7 + 4 * near, 0.92 + randf() * 0.16); P.slash(e.p, e.d); P.him.cut(); if s.deep.on: P.deep.cut(2, e.d)
			m.shake(0.10 + 0.2 * near); if near > 0.55 or not s.deep.on: sheet.cut(m.cam, e.p, e.d, 0.016 + 0.022 * near); m.shake(0.16 + 0.24 * near)
			if s.at == 0: var n: int = P.cut_city(e.p, e.d, 2); if n > 0: S_.play("boom", -16, 0.7)
			var q := m.pl.p.x as float; var fy: float = w.floor_under(q, m.pl.p.y) if not s.deep.on else -99.0; if absf(e.d.y) > 0.2 and fy > -50.0: var x: float = e.p.x + e.d.x / e.d.y * (fy - e.p.y); B.sparks(Vector2(x, fy + 0.1), Vector2.UP, 14, 15, Color("FF8090")); K.debris(Vector2(x, fy), 3, 8, Color("E8E4F8"), 0.2, Vector2.UP, 0.22)
		"threaded": learn("d_cut" if not s.deep.on else "d_fly"); S_.play("catch", -3, 1.2); S_.play("snap", -6, 1.4); m.slow = minf(m.slow, 0.45); m.stop = maxf(m.stop, 0.05); B.ring(p, 3.0, CYAN, 0.3, 0.12); P.streak(e.p, e.to, false); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "THREADED", CYAN, 42); m.buzz(20)
		"slip": S_.play("slip", -4, 1.2); m.slow = minf(m.slow, 0.5); m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "SLIPPED", CYAN, 40)
		"rush": S_.play("charge", -6, 1.5); X.glint(p, 2.2, 1, 0.4)
		"clash": learn("d_rush"); S_.play("steel", -1, 0.9); m.stop = maxf(m.stop, 0.12); m.shake(0.7); sheet.impact(0.075); P.pulse = 1.0; P.hit_at = Vector3(p.x, p.y, 0); X.glint(p, 3.2, 0, 0.2); B.sparks(p, Vector2.ZERO, 26, 20, GOLD); m.buzz(35)
		"beat":
			P.pulse = 1.0; P.hit_at = Vector3(p.x, p.y, 0); if e.met: learn("d_clash"); S_.play("steel", -3, 0.95 + 0.09 * e.n); m.stop = maxf(m.stop, 0.075); m.shake(0.45); X.glint(p, 2.2, 0, 0.16); B.sparks(p, Vector2.ZERO, 20, 19, GOLD); B.ring(p, 4.0, PALE, 0.25, 0.10); m.buzz(18)
			else: S_.play("clang", -5, 0.6); m.shake(0.3); m.hud.pop(Vector3(p.x, p.y + 2.2, 1), "ON THE RING", RED, 36)
		"clash_won":
			S_.play("strike", 0, 0.7); S_.play("blast", -4, 0.8); m.stop = maxf(m.stop, 0.12); m.slow = minf(m.slow, 0.35); m.shake(1.0); sheet.impact(0.08); X.glint(p, 2.0, 0, 0.18); P.streak(e.p, e.to, true); B.sparks(p, e.d, 40, 26, GOLD); B.ring(p, 6.0, GOLD, 0.4, 0.14); m.buzz(60); m.fling_t = 0.6
			for i in 5: var q: Vector2 = e.p.lerp(e.to, i / 4.0); X.put(1, Vector3(q.x, q.y, -2.5), 1.5, 0.8, 0.05 * i, 1.0); K.debris(q, 3, 10, Color("D8D4F4"), 0.4, e.d, 0.3)
		"clash_lost": S_.play("heavy", -2, 0.7); m.shake(0.9); sheet.cut(m.cam, p, Vector2(0.3, 1).normalized(), 0.05, 0.4); P.slash(p, Vector2(0.3, 1).normalized())
		"knot_full": S_.play("unbound", -4, 1.2); B.ring(p, 3.4, CYAN, 0.4, 0.10); m.hud.pop(Vector3(p.x, p.y + 2.6, 1), "HOLD THREAD", CYAN, 44)
		"knot": sheet.say("THE KNOT", CYAN, 0.95, 0.36); S_.play("whirl", -2, 0.7); S_.play("unbound", -3, 0.6); m.shake(0.4); m.slow = minf(m.slow, 0.8)
		"knot_go": S_.play("sling", 0, 0.6); m.shake(0.5); P.streak(e.p, e.to, false); m.stop = maxf(m.stop, 0.05)
		"knot_hit":
			S_.play("blast", 0, 0.55); S_.play("tear", -2, 0.7); m.stop = maxf(m.stop, 0.16); m.slow = minf(m.slow, 0.3); m.shake(1.0); sheet.impact(0.10, Color(0.0, 0.02, 0.10), Color(0.75, 1.0, 1.0)); m.buzz(70); P.hit_at = Vector3(p.x, p.y, 0); P.pulse = 1.0; B.ring(p, 9.0, CYAN, 0.55, 0.10)
			B.sparks(p, Vector2.ZERO, 44, 26, CYAN); for i in 4: X.put(1, Vector3(p.x + randf() * 8 - 4, p.y + randf() * 6 - 3, -2.6), 2.0, 1.0, 0.04 * i, 1.0)
			for i in 6: K.debris(p, 3, 14, [Color("D8D4F4"), Color("2B62C8"), Color("E8B84A")][i % 3], 0.6, e.d.rotated(i - 3.0), 0.34)
		"chain_end": if e.n >= 8: m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "%d BLOWS" % e.n, PALE, 34)
		"split": P.split(e); S_.play("creak", -4, 0.8); S_.play("boom", -7, 0.8); m.shake(0.4); for i in 3: B.dust(p + Vector2(i * 2 - 2, 0), 3, 4.0, 0.7, Color(0.8, 0.8, 1.0, 0.4))
		"piece": P.piece_back(e.i); S_.play("thud", -12, 0.7)
		"turn": S_.play("snip", -3, 0.6); m.slow = minf(m.slow, 0.5); m.shake(0.5); m.hud.word_t = 9.0
		"moved":
			P.flash = 1.0; P.fresh_place(); sheet.cuts.clear(); sheet.impact(0.07); S_.play("rip" if s.at not in [2, 3] else "world", 0, 0.8); m.shake(0.9); m.cp = _want_now(); m.weaver.near = 0.0; if s.at == 2: P.deep.yaw = 1.0
			if s.at == 4: sheet.gap = 0.0; sheet.cut(m.cam, Vector2(620, 6), Vector2(0.243, 0.970), 0.10, 0.6); P.slash(Vector2(620, 6), Vector2(0.243, 0.970), true)
		"place": m.hud.word_t = 9.0; sheet.say(e.name, CYAN if e.i == 4 else RED, 1.0) if e.i == 1 else null; if e.i == 1: S_.play("wind", -5, 0.6)
		"pull_tell": S_.play("creak", -4, 1.4)
		"pull": S_.play("rip", -7, 1.3); m.shake(0.6, Vector2(0.5, 0)); m.buzz(20)
		"torn": S_.play("rip", -2, 0.8); m.shake(0.8); m.hud.pop(Vector3(620, 9, 1), "TORN", RED, 54)
		"stitch": learn("d_sew"); S_.play("stitch", -3, 0.8 + 0.05 * e.n); S_.play("snap", -10, 0.9 + 0.05 * e.n); m.shake(0.12); m.buzz(10)
		"whole_": S_.play("weave", 0, 0.9); S_.play("gold", -3, 0.8); sheet.impact(0.07, Color(0.0, 0.03, 0.12), Color(0.72, 1.0, 1.0)); m.shake(0.6); B.ring(p, 6.0, CYAN, 0.6, 0.12); m.slow = minf(m.slow, 0.5)
		"toss": S_.play("spring", -3, 0.7); B.ring(p, 3.0, CYAN, 0.3, 0.10); B.sparks(p, Vector2.UP, 16, 15, CYAN); m.shake(0.3)
		"free":
			S_.play("strike", 0, 0.6); S_.play("blast", -1, 0.5); S_.play("rip", 0, 0.6); S_.play("weave", -1, 0.7); S_.play("steel", 0, 0.6); m.stop = maxf(m.stop, 0.22); m.shake(1.0); sheet.impact(0.14); P.free_t = 0.0; P.pulse = 1.0; m.buzz(80); m.new_best = false; roll("free"); won(); B.sparks(p, e.get("d", Vector2.RIGHT), 60, 28, GOLD); X.glint(p, 1.5, 0, 0.3)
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
func breathe(dt: float) -> void:
	_acts(); if dt <= 0: return
	if s.deep.on and s.deep.k == "fly": pass_ += s.deep.speed * dt
	if pass_ > next_: pass_ = 0.0; next_ = 26.0 + randf() * 26.0; m.sfx.play("whirl", -14, 0.5 + 0.25 * randf(), 0.1)      # a tower goes by
	var B = m.bits; var c: Vector3 = m.cam.position
	if s.at == 0 and randf() < 0.5: B.put("spark", Vector2(c.x + randf() * 56 - 26, c.y + randf() * 26 - 14), Vector2(-1.2, 0.5 + randf()), 2.2, 0.055, [Color("FF5A70"), Color("D8E4FF"), Color("8FE8FF")][randi() % 3], -0.2, 0.1, -3.0 + randf() * 5)
	elif s.at == 1: B.put("spark", Vector2(c.x + randf() * 60 - 30, c.y - 16), Vector2(0, 38 + randf() * 14), 0.9, 0.05, Color("D8E4FF"), 0, 0.0, -4.0 + randf() * 6)
	elif s.at == 4 and randf() < 0.6: var x := c.x + randf() * 56 - 28; var his: bool = x > m.place.border(); B.put("spark", Vector2(x, c.y + randf() * 20 - 12), Vector2(0, 1.5 + randf()) if his else Vector2(randf() - 0.5, 0.6), 1.8, 0.06, RED if his else CYAN, -0.2, 0.1, -3.0 + randf() * 5)
