extends "res://view/heaven.gd"
# BURN HIS FLEET as main.gd plays it: stage, eye, FILM SHOTS (a turning camera), words, sounds. Rules: sim/fleet.gd, picture: view/war_place.gd, design: docs/2026-12-29-burn-his-fleet.md
const WarPlace := preload("res://view/war_place.gd"); const PilotF := preload("res://sim/pilot_fleet.gd"); const FIRE := Color("FF8A34")
var shot := {}      # the film that runs: {k: name, t: s, p, i}. Empty = he plays
var blend := 0.0; var from_ := Transform3D.IDENTITY; var chain_pop := 9.0; var last_gold := 9.0; var ship_t := 9.0; var ship_i := 0; var booms := 0.0
func _init() -> void:
	KEY = "fleet"; INTRO = 9.0; WHY = {"thorn": "RED SPIKES. WAIT", "great": "CATCH IT WITH THE THREAD", "blade": "STABBED", "ball": "SHOT", "powder": "BLOWN UP", "wave": "JUMP OVER THE WAVE", "fire": "THE FIRE", "rain": "FIRE FROM THE SKY", "sea": "HIT THE KITES"}
	HINT = {"f_run": ["RUN AND JUMP, THEN HIT THE KITE", "A D and %jump. Then %hit: you fly to it", "then HIT: you fly to it", "A / cross, then X / square: you fly to it"], "f_gold": ["HIT AGAIN AS YOU COME OFF", "%hit once more, just after the blow", "HIT once more, just after the blow", "X / square once more, just after the blow"]}
func new_place(): return WarPlace.new()
func far() -> int: return m.prefs.far_fleet
func reach(k: int) -> void: m.prefs.far_fleet = maxi(m.prefs.far_fleet, k)
func can_reach(k: int) -> bool: return m.pl.ground and s.reached(k, m.pl)
func setup(main) -> void: m = main; w = m.w; s = w.sky; pilot = PilotF.new(); pilot.w = w; pilot.pl = m.pl; pilot.react = float(m._arg("--late=", "0.05")); pilot.sloppy = int(m._arg("--sloppy=", "0")); m.place.link(m.bits, m.prefs)
func fresh() -> void: end_t = -1.0; free_ = false; shot = {}; blend = 0.0; m.place.fresh(); chain_pop = 9.0; ship_t = 9.0; m.place.show_ = {}
func done() -> void: m.place.show_ = {}; m.place.inside = false; shot = {}; blend = 0.6; from_ = m.cam.transform

## the title: he stands on the whale, his back to nobody, and the fleet burns behind him
func poster() -> void: var pl = m.pl; pl.numb = false; pl.p = Vector2(2.0, 1.0); pl.prev = pl.p; pl.v = Vector2.ZERO; pl.ground = true; pl.face = 1.0; s.time += T.DT

# ------------------------------------------------------------------ the eye while he plays: wide, a little ahead, on the tower it looks up, on the last ship it holds the whole deck
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; if m.mode == "title": return Vector3(9.0, 4.2, 25.0)
	var x: float = p.x + m.lead * 0.7 + 3.6; var y := p.y + 2.0; var z := 25.0 + clampf(pl.speed() - 9.0, 0, 16) * 0.22; var o = s.here(p.x)
	if o and o.i == 3 and p.x > o.x0 - 6.0: x = lerpf(x, 454.0, 0.65); y = p.y + 3.4; z = 27.0
	if o and o.i == 4: x = lerpf(p.x, 562.0, 0.38); y = lerpf(p.y, o.y + 6.0, 0.55) + 1.0; z = 31.0
	if o and o.i == 4 and s.great.on and p.x > 538.0: x = maxf(x, minf(p.x + 9.0, 584.0)); z = 33.0      # the great gun belongs in the picture before it fires
	if s.storm.on: x -= 1.5; z += 4.0
	if pl.a and not pl.a.foe and pl.a.kind != "great": y = lerpf(y, pl.a.p.y - 3.2, 0.4)
	if s.great.ball: z = 34.0; x = p.x + 6.0
	if s.over: var u := smoothstep(0.0, 4.0, s.end_t); x = lerpf(x, 650.0, u); y = lerpf(y, 27.0, u); z = lerpf(z, 36.0, u)
	if m.hud.touch and m.mode == "play": y -= 1.1
	var h := z * tn; y = clampf(y, p.y + 3.4 - h, p.y - (4.6 if m.hud.touch else 2.6) + h); x = clampf(x, p.x + 3.0 - h * asp, p.x - 5.0 + h * asp); return Vector3(x, y, z)
func open_eye() -> Vector3: return Vector3(5.0, 2.4, 25.0)

# ------------------------------------------------------------------ film
func roll(k: String, o := {}) -> void: shot = o; shot["k"] = k; shot["t"] = 0.0
func filming() -> bool: return not shot.is_empty() or m.intro > 0
func _look(cam: Camera3D, at: Vector3, to: Vector3, lean := 0.0) -> void: cam.position = at; cam.look_at(to, Vector3.UP); cam.rotate_object_local(Vector3.BACK, lean)
## after everything else has moved the camera: in a shot it stands somewhere else, and turns
func film(cam: Camera3D, real: float) -> void:
	m.place.blasts.thin = 0.4 if m.level >= 3 else 1.0      # a weak device draws less smoke, not less fire
	chain_pop += real; last_gold += real; ship_t += real; if m.paused or m.warm_n > 0: return
	var pl = m.pl; var p := Vector3(pl.p.x, pl.p.y, 0); var play := cam.transform
	if m.intro > 0: _film_open(cam, INTRO - m.intro); from_ = cam.transform; blend = 0.7; return
	if m.mode == "title": _look(cam, Vector3(-9.5 + 0.5 * sin(m.started * 0.21), 2.3 + 0.2 * sin(m.started * 0.3), 9.5), Vector3(14.0, 7.0, -8.0)); return
	if not shot.is_empty() and m.prefs.zooms:
		shot.t += real; var t: float = shot.t; var o = s.ships[shot.i] if shot.has("i") else null
		match shot.k:
			"thru":
				if s.thru >= 0.0: m.slow = minf(m.slow, 0.42 if s.thru < 0.5 else 0.30)
				m.place.inside = s.thru >= 0.0 and s.thru < 0.44
				if m.place.inside: _belly(cam, p, t)      # through its belly: nothing but fire and beams
				else:
					if not shot.has("b"): shot["b"] = t; m.trauma = 0.9
					var u: float = t - shot.b; var c := Vector3(o.core.x, o.y + 1.0, 0); var e := 1.0 - exp(-u * 1.4); _look(cam, c + Vector3(-16.0 + 22.0 * e, 7.0 + 3.0 * e, 50.0 - 6.0 * e), c + Vector3(3.0 + 8.0 * e, 1.0, 0), -0.05); if u > 1.75 or s.thru < 0.0 and s.f != null: _cut_back(cam)
			"free":
				if t < 2.6: var u := t / 2.6; _look(cam, Vector3(590.0 + 10.0 * u, 34.0 + 4.0 * u, 58.0 - 6.0 * u), Vector3(572.0 + 14.0 * u, 26.0, 0), 0.04); m.slow = minf(m.slow, 0.55)
				elif t < 5.4: var u := (t - 2.6) / 2.8; _look(cam, p + Vector3(6.5 + 1.0 * u, 0.6 + 0.4 * u, 7.5 + 1.5 * u), p + Vector3(-7.0, 3.2, -6.0), -0.04)
				elif t < 12.0: var u := smoothstep(0.0, 1.0, (t - 5.4) / 5.0); _look(cam, p + Vector3(-7.0 - 3.0 * u, 1.6 + 3.0 * u, 11.0 + 15.0 * u), p + Vector3(9.0, 5.0 + 1.5 * u, -8.0))
				else: _cut_back(cam)
		from_ = cam.transform; blend = 0.55 if shot.is_empty() else blend; return
	shot = {}; m.place.inside = false
	if blend > 0.0: blend = maxf(0.0, blend - real); var u := smoothstep(0.0, 1.0, blend / 0.6); cam.transform = play.interpolate_with(from_, u)
func _cut_back(cam: Camera3D) -> void: shot = {}; from_ = cam.transform; blend = 0.6
func _belly(cam: Camera3D, p: Vector3, t: float) -> void:
	_look(cam, p + Vector3(-6.0 + t * 2.0, 3.4, 8.0 + t * 2.0), p + Vector3(2.0, -0.8, -2.0), 0.12); m.trauma = maxf(m.trauma, 0.5); var X = m.place.blasts; var d := Vector3(m.pl.v.x, m.pl.v.y, 0).normalized()
	for i in 2: X.put(1, p + d * 6.0 + Vector3(randf() * 44 - 22, randf() * 30 - 15, -15.0 - randf() * 4.0), 11.0, 0.9, -0.12)      # the dark of the hold behind him
	if randf() < 0.75:
		var a := randf() * TAU; X.put(0, p + d * 3.0 + Vector3(cos(a) * (8.0 + randf() * 8.0), sin(a) * (6.0 + randf() * 5.0), -7.0 - randf() * 5.0), 2.4 + randf() * 2.6, 0.7, -0.16, -0.2)      # fire all round him, never on him
	for i in 2: m.marks.debris(Vector2(p.x, p.y) + Vector2(d.x, d.y) * 11.0 + Vector2(randf() * 18 - 9, randf() * 14 - 7), 1, 5.0, [Color("241A5C"), Color("C41F4E"), Color("E8A83C")][randi() % 3], 0.6, Vector2(-d.x, -d.y) * 2.0, 0.9)
	m.bits.sparks(Vector2(p.x, p.y) + Vector2(d.x, d.y) * 7.0 + Vector2(randf() * 10 - 5, randf() * 8 - 4), Vector2(-d.x, -d.y), 5, 26, FIRE)
func _film_open(cam: Camera3D, t: float) -> void:
	if t < 3.3: var u := t / 3.3; _look(cam, Vector3(36.0 + 16.0 * u, 1.5 + 5.0 * u, 30.0 - 6.0 * u), Vector3(82.0 + 8.0 * u, 5.5 + 2.0 * u, -4.0), 0.05 - 0.05 * u)      # past the bow with his face on it
	elif t < 5.7: var u := (t - 3.3) / 2.4; _look(cam, Vector3(-17.0 + 4.0 * u, 7.5, 19.0), Vector3(12.0, 5.0, -4.0), -0.04)      # they fire at the whale
	elif t < 7.7: var u := (t - 5.7) / 2.0; _look(cam, Vector3(-1.4 - 1.0 * u, 1.35, 4.2 + 1.0 * u), Vector3(-4.6, 2.0, 0.0), 0.06)      # he looks up
	else: var u := smoothstep(0.0, 1.0, (t - 7.7) / 1.3); _look(cam, Vector3(lerpf(-14.0, 1.0, u), lerpf(4.0, 3.0, u), lerpf(10.0, 25.0, u)), Vector3(lerpf(20.0, 1.0, u), lerpf(7.0, 3.0, u), 0.0))
func intro(real: float) -> void:
	var was: float = m.intro; m.intro = maxf(0.0, was - real); var at := func(q: float) -> bool: return was > INTRO - q and m.intro <= INTRO - q
	var P = m.place; var t: float = INTRO - m.intro; P.show_["on"] = true
	if P.show_.has("whale"): P.show_.whale += real
	if at.call(0.3): m.hud.tale("HE SENT HIS WHOLE FLEET", 2.8); m.sfx.play("horns", -6, 0.5)
	for i in 5: if at.call(1.5 + i * 0.28): var x := 78.0 + i * 5.5; P.blasts.boom(Vector2(x, 2.8), 2.6, 0.5, 4.2); m.sfx.play("cannon", -7 + randf() * 2, 0.9 + randf() * 0.2); m.shake(0.35)
	for q in [[3.6, 14, 1], [3.95, 5, -3], [4.3, 20, 6], [4.6, -9, -2], [4.9, 9, 9], [5.2, 2, 6]]: if at.call(q[0]): P.blasts.boom(Vector2(q[1], q[2]), 4.2, 1.0, -5.0); m.sfx.play("blast", -5, 0.9 + randf() * 0.2); m.shake(0.7); P.show_["whale"] = 0.0
	if at.call(3.5): m.hud.tale("ONE THREAD STANDS IN THE WAY", 2.1)
	if at.call(5.72): m.marks.clear()      # no plank flies through his portrait
	if at.call(5.9): m.sfx.play("wind", -8, 0.7); m.hud.tale("YOURS", 1.6)
	if at.call(7.7): m.sfx.play("unbound", -4, 0.8); m.hud.tale("BURN IT DOWN", 1.5); m.shake(0.3)
	if m.intro <= 0: done()

# ------------------------------------------------------------------ what is said
func look() -> Dictionary:
	var q: Dictionary = s.marked; var k: Dictionary = m.prefs.known; var n := func(a: String, c: int) -> bool: return k.get(a, 0) < c
	if s.great.ball and s.great.ball.spin < 0 and not s.great.ball.back and n.call("f_great", 3): return {"k": "thread", "say": "CATCH IT", "at": s.great.ball.p + Vector2(0, 2.8), "go": s.great.ball.p.distance_to(m.pl.p) < 12.0}
	if q.is_empty(): return {}
	if q.red and n.call("f_red", 2): return {"k": "", "say": "WAIT", "at": q.p + Vector2(0, 1.5)}
	if q.red: return {}
	var g: Array = {"kite": ["f_kite", 3, "HIT"], "foe": ["f_foe", 3, "HIT"], "gun": ["f_gun", 3, "BREAK THE GUN"], "core": ["f_core", 4, "THROUGH IT"], "shell": ["f_shell", 2, "SEND IT BACK"], "barrel": ["f_barrel", 1, "LIGHT IT"]}.get(q.part, []); if g.is_empty() or not n.call(g[0], g[1]): return {}
	return {"k": "hit", "say": g[2], "at": q.p + Vector2(0, q.r + 0.7), "go": q.part == "core"}
func hint() -> String:
	var k: Dictionary = m.prefs.known; if m.pl.p.x < 9.0 and k.get("f_kite", 0) < 2: return "f_run"
	return "f_gold" if k.get("f_gold", 0) < 3 and s.golds < 3 and s.ships[0].seen and not s.ships[0].gone else ""

# ------------------------------------------------------------------ what happens
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place; var X = P.blasts
	match e.type:
		"flash": S_.play("strike_go", -9, 1.25 if e.gold else 1.0); P.streak(e.p, e.to, e.gold); B.sparks(e.p, e.p - e.to, 6, 9, CYAN if not e.gold else GOLD)
		"strike":
			learn({"kite": "f_kite", "foe": "f_foe", "gun": "f_gun", "core": "f_core", "shell": "f_shell", "barrel": "f_barrel"}.get(e.part, "f_foe")); chain_pop = 0.0; var hard_: float = 1.0 if e.gold else 0.55; S_.play("strike", -4 if e.gold else -6, 0.94 + 0.02 * mini(e.n, 14)); m.stop = maxf(m.stop, 0.085 if e.gold else 0.045); m.shake(0.20 + 0.22 * hard_, e.d * (0.25 + 0.25 * hard_))
			B.arc(e.p, e.d, 2.6 if e.gold else 2.0, Color(2.0, 1.5, 0.6) if e.gold else Color(1.4, 1.9, 2.0), {"span": 2.8, "life": 0.15, "still": true, "flip": e.n % 2 == 0, "thick": 0.42}); B.sparks(e.p, e.d, 8, 17, GOLD if e.gold else PALE); X.glint(e.p, 2.6 if e.gold else 1.5, 0 if e.gold else 2, 0.16); m.buzz(16 if e.gold else 9)
			if e.gold: learn("f_gold"); last_gold = 0.0; S_.play("gold", -9, 0.9 + 0.03 * mini(e.n, 14))
			if e.n in [10, 20, 30, 40, 50]: m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "%d WITHOUT TOUCHING DOWN" % e.n if e.n < 20 else "%d IN A ROW" % e.n, GOLD, 44)
		"no": learn("f_red"); S_.play("clang", -2, 0.8); m.stop = maxf(m.stop, 0.08); m.hud.pop(Vector3(p.x, p.y + 1.8, 1), "NOT WHEN RED", RED, 38)
		"foe_hit": S_.play("hit", -5, 0.8); X.glint(p, 1.4)
		"gun_hit": S_.play("clang", -4, 0.8 + 0.2 * (1.0 - e.left)); B.sparks(p, e.d, 14, 15, GOLD)
		"gun_down": S_.play("clang", -3, 0.6); m.slow = minf(m.slow, 0.55); m.hud.pop(Vector3(p.x, p.y + 2.6, 1), "GUN DOWN" if e.n > 0 else "LAST GUN", GOLD, 40)
		"kite_down": S_.play("splinter", -8, 1.4)
		"return_shot": S_.play("strike", -4, 1.4); B.sparks(p, e.d, 12, 18, GOLD)
		"down":
			S_.play("splinter", -10 if e.why == "strike" else -14, 0.9 + randf() * 0.4); K.debris(p, 4 if e.why == "strike" else 2, 9, [Color("F4E2D8"), Color("C41F4E"), Color("6A34A8")][randi() % 3], 0.0, e.d, 0.24)
		"bowl": S_.play("hit", -7, 0.7); B.sparks(p, Vector2.ZERO, 6, 12, PALE); X.glint(p, 1.2)
		"poof": for i in 3: B.put("dust", p, Vector2.from_angle(randf() * TAU) * 2.0, 0.5, 0.5, Color(0.8, 0.7, 0.95, 0.4), 0, 2)
		"blast":
			var big_: bool = e.k in ["ship", "gun", "barrel", "boom", "rain"]; var near := smoothstep(34.0, 6.0, p.distance_to(m.pl.p)); var d_: Vector2 = p - m.pl.p; var at_ := p
			if d_.length() < 2.6: at_ = m.pl.p + Vector2(-signf(m.pl.v.x) if absf(m.pl.v.x) > 1.0 else -m.pl.face, -0.55) * (0.9 + 0.42 * e.r)      # behind him and under him: he himself stays to be seen
			X.boom(at_, e.r * (1.0 if e.k != "ship" else 1.15), {"ship": 1.0, "gun": 1.0, "barrel": 0.8, "boom": 0.8, "rain": 0.7, "gold": 0.25, "kite": 0.45}.get(e.k, 0.5), -0.9 if e.k != "ship" else 2.2 if randf() < 0.4 else -3.0)
			if e.k == "gold": B.ring(p, e.r, GOLD, 0.28, 0.10)
			S_.play("blast" if big_ else "pop", (-3 if big_ else -9) - 9 * (1.0 - near), 0.85 + randf() * 0.3); m.shake((0.45 if big_ else 0.12) * near); if big_ and near > 0.6: m.buzz(22)
		"foe_tell": X.glint(p + Vector2(0, 1.9), 0.9, 1, 0.35); S_.play("ui", -13, 1.9)
		"lunge": S_.play("swing", -9, 1.3)
		"foe_land": S_.play("thud", -13, 1.5); B.dust(p - Vector2(0, 0.9), 3, 2.5, 0.5, Color(0.8, 0.7, 0.95, 0.4))
		"aim": S_.play("ui", -14, 1.4); X.glint(p + Vector2(0, 0.3), 0.9, 1, 0.4)
		"shot": S_.play("shot" if e.small else "cannon", -9 if e.small else -5, 0.95 + randf() * 0.1); X.boom(p + e.d * 0.6, 0.9 if e.small else 2.0, 0.1 if e.small else 0.35, 0.3); if not e.small: m.shake(0.22)
		"boom_tell": S_.play("fuse", -6, 1.2); X.glint(p + Vector2(0, 1.7), 1.2, 1, 0.5)
		"thorns": if absf(p.x - m.pl.p.x) < 16.0: S_.play("clang", -15 if e.out else -21, 1.9 if e.out else 1.3)
		"slam_tell": S_.play("creak", -6, 0.8); X.glint(p + Vector2(0, 2.8), 1.6, 1, 0.6)
		"slam": S_.play("heavy", -3, 0.8); m.shake(0.5, Vector2(0, -0.3)); B.dust(p, 9, 6.0, 0.9, Color(0.85, 0.7, 0.95, 0.5)); K.debris(p, 5, 8, Color("C41F4E"), 0.0, Vector2.UP, 0.26)
		"gun_tell": S_.play("fuse", -9, 1.5)
		"shell_hit": X.boom(p, 1.3, 0.2, 0.2); S_.play("pop", -9)
		"ship": ship_t = 0.0; ship_i = e.i; say(e.name, GOLD if e.i != 2 else FIRE); S_.play("horns", -7, 0.45); P.bloom(p, 1.0)
		"wave": S_.play("horns", -9, 0.7); m.hud.pop(Vector3(m.pl.p.x, m.pl.p.y + 3.0, 1), "WAVE %d OF %d" % [e.n, e.of], PALE, 42)
		"core": S_.play("unbound", -5, 0.7); S_.play("creak", -4, 0.6); P.bloom(p, 1.0); X.glint(p, 5.0, 0, 0.6); say("ITS HEART IS OPEN", FIRE); m.shake(0.3)
		"thru": X.F = X.F.filter(func(q): return q[5] != 4); S_.play("tear", -1, 0.9); S_.play("blast", -1, 0.6); m.stop = maxf(m.stop, 0.12); m.shake(1.0); roll("thru", {"i": e.i}); m.buzz(60)
		"sunk":
			S_.play("tear", -3, 0.7); S_.play("boom", -1, 0.55); m.shake(0.9); P.bloom(p, 1.0); m.fling_t = 0.8; if e.i < s.LAST: say("%s IS GONE" % e.name.trim_prefix("THE ") if e.i != 2 else "OUT OF THE FIRE", GOLD)
			if e.i == 2: for i in 9: X.boom(p + Vector2(i * 4 - 26, randf() * 8 - 6), 5.0, 1.0, -2.0)
		"crack": S_.play("creak", -7, 1.2); B.dust(p, 5, 4.0, 0.6, Color(0.9, 0.6, 0.6, 0.4))
		"break": S_.play("tear", -7, 1.2); m.shake(0.3)
		"run": S_.play("roar", -7, 0.6); say("IT BURNS! RUN", FIRE); m.shake(0.7); m.buzz(50)
		"rain_tell": S_.play("whistle", -9, 0.95 + randf() * 0.1)
		"great_tell": S_.play("charge", -3, 0.6); say("THE GREAT GUN", RED); m.shake(0.4)
		"great": S_.play("cannon", 0, 0.6); S_.play("blast", -3, 0.6); X.boom(p + Vector2(1.5, 0), 6.0, 1.0, -1.5); m.shake(0.9); m.slow = minf(m.slow, 0.5)
		"hold": learn("f_great"); S_.play("catch", -2, 0.8); S_.play("whirl", -3, 0.6); m.slow = minf(m.slow, 0.45); say("BACK TO HIM", CYAN); m.shake(0.4)
		"return": S_.play("sling", -1, 0.7); m.shake(0.5); P.streak(e.p, e.to, true); B.ring(p, 4.0, CYAN, 0.35, 0.12)
		"great_down": S_.play("tear", -1, 0.6); S_.play("blast", 0, 0.5); m.stop = maxf(m.stop, 0.12); m.slow = 0.3; m.shake(1.0); for i in 6: X.boom(p + Vector2(randf() * 12 - 6, randf() * 8 - 3), 5.0, 1.0, -2.0 - i)
		"toss": S_.play("spring", -3, 0.6); S_.play("steam", -9, 1.2); P.splash(p.x); _spray(p, 26, 15.0); m.shake(0.35)
		"chain_end": if e.n >= 8: m.hud.pop(Vector3(p.x, p.y + 2.0, 1), "%d BLOWS" % e.n, PALE, 34)
		"free":
			S_.play("blast", 0, 0.5); S_.play("tear", 0, 0.5); S_.play("unbound", -1, 0.6); S_.play("horns", -3, 0.7); m.stop = maxf(m.stop, 0.18); m.shake(1.0); P.free_t = 0.0; P.bloom(p, 1.0); m.buzz(80); m.new_best = false; roll("free"); won()
		_: return false
	return true
func won() -> void:
	m.mode = "win"; m.win_t = -7.6; m.final_t = 0.0; end_t = 0.0; m.prefs.fleet = maxi(m.prefs.fleet, 2); m.prefs.far_fleet = 0; m.prefs.fleet_chain = maxi(m.prefs.fleet_chain, s.best_chain); var b: float = m.best(); m.new_best = m.from == 0 and not m.eased and (b <= 0 or m.clock < b); if m.new_best: m.prefs.times[m._race_of()] = m.clock
	m.prefs.write()
func behind(n: int) -> Vector2:
	var c := Vector2([570, 454, 350, 219, 96, 640, 60, 4][clampi(n, 0, 7)], [32, 30, 10, 10, 8, 22, 8, 4][clampi(n, 0, 7)]); m.cam.position = Vector3(c.x, c.y, 34); for i in 2: m.place.blasts.boom(c + Vector2(i * 6, 0), 3.0, 1.0)
	m.place.blasts.glint(c); m.place.streak(c, c + Vector2(6, 0), true); return c
func win_words() -> Array: return ["HIS FLEET IS BURNING", "%d FELLED   %d IN A ROW" % [s.felled, s.best_chain]]
## the war around him: guns far away, sparks and ash in the air
func breathe(dt: float) -> void:
	if dt <= 0: return
	var B = m.bits; var c: Vector3 = m.cam.position; var X = m.place.blasts; booms -= dt
	if randf() < 0.6: B.put("spark", Vector2(c.x + randf() * 56 - 26, c.y + randf() * 26 - 14), Vector2(-1.5 - randf() * 2.0, 0.9 + randf()), 2.2, 0.06, [Color("FF8A34"), Color("FFC070"), Color("FF4A5E")][randi() % 3], -0.3, 0.1, -3.0 + randf() * 5)
	if booms <= 0.0 and X.F.size() < 60: booms = 0.35 + randf() * 0.9; var z := -34.0 - randf() * 34.0; var k := (c.z - z) / c.z; X.far_boom(Vector3(c.x + (randf() - 0.35) * 30.0 * k, c.y + (randf() * 12.0 - 3.0) * k, z), 3.0 + randf() * 4.0); m.sfx.play("far_gun", -17 + randf() * 5, 0.8 + randf() * 0.4)
	if m.mode == "win" and s.end_t < 5.0 and randf() < 0.25: X.boom(Vector2(530 + randf() * 80, 14 + randf() * 16), 4.0 + randf() * 3.0, 0.8, -2.0 - randf() * 5.0)
