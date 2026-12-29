extends RefCounted
# THE STOLEN SKY as main.gd plays it: stage, eye, words, sounds, the story before and after. Rules: sim/sky.gd, picture: view/sky_place.gd, design: docs/2026-12-28-stolen-sky.md
const T := preload("res://sim/tune.gd"); const Place_ := preload("res://view/sky_place.gd"); const PilotS := preload("res://sim/pilot_sky.gd"); const GOLD := Color("FFC64A"); const PALE := Color("FFF3D0"); const CYAN := Color("64F5FF"); const PINK := Color("FF7AB8"); const RED := Color("FF4058")
## somebody has to stand where the king stands in the other game: nobody does
class Nobody:
	var on := false; var st := "sleep"; var t := 9.0; var x := -9999.0; var px := -9999.0; var y := 0.0; var H := 1.0; var hp := 1.0; var HP := 1.0; var stg := 0.0; const N := {"full": 1.0}; var phase := 0; var face := 1; var vx := 0.0; var guest := false; var limbs := []; var bolts := []; var waves := []; var fight_t := 0.0; var falls := 0; var fin := false; var grade := 0; var cx := 0.0; var strings := []
	func body() -> Rect2: return Rect2(-9999, 0, 0, 0)
	func down_for() -> float: return 1.0
var KEY := "sky"; var WHY := {"storm": "THE STORM", "crow": "PECKED", "bolt": "LIGHTNING", "sea": "HOLD ON TO SOMETHING", "hook": "HOOKED"}
var INTRO := 9.6
var m; var w; var s; var pilot; var said := {}; var end_t := -1.0; var last := 0; var eye_k := 0.0; var free_ := false; var chase := 0.0
func setup(main) -> void: m = main; w = m.w; s = w.sky; pilot = PilotS.new(); pilot.w = w; pilot.pl = m.pl; pilot.react = float(m._arg("--late=", "0.05")); pilot.sloppy = int(m._arg("--sloppy=", "0"))
func stand_in(pl, _dt: float): return pl      # who is played instead of him: the duel turns him into the depth
func new_place(): return Place_.new()
func far() -> int: return m.prefs.far_sky
## where a run begins, and which of two places is further
func first() -> int: return 0
func rank(k: int) -> int: return k
func reach(k: int) -> void: m.prefs.far_sky = maxi(m.prefs.far_sky, k)
func can_reach(k: int) -> bool: return m.pl.p.x > w.checks[k].x and (m.pl.ground or k == 5) and (k != 5 or s.whale.dived)
func film(_cam: Camera3D, _real: float) -> void: pass
func win_words() -> Array: var lit: int = s.lit(); var all: int = s.stars.size(); return ["THE SKY IS FREE", "%d OF %d STARS" % [int(lit * clampf(m.win_t - 0.4, 0, 1)), all] if lit < all else "ALL THE STARS SHINE"]
func filming() -> bool: return m.intro > 0
func buttons() -> Dictionary: return pilot.input(T.DT)
func fresh() -> void: end_t = -1.0; free_ = false; chase = 0.0; m.place.free_t = -1.0; m.place.wave = 999.0; m.place.wake_a = _wake(); m.place.wake_b = _wake(); m.place.heart.position.y = s.HEART.y + 1.0
func _wake() -> float: return minf(1.0, 0.66 + 0.07 * s.whole.count(true) + 0.003 * s.lit())

## the title: he stands on the whale and the whole sky is awake. No rules run, only the breath
func poster() -> void:
	var o = s.whale; o.st = "ride"; o.aboard = true; o.x = 420.0; o.y = s.BACK + 0.6 * sin(m.started * 0.5); o.clock += T.DT; o.v = 0.0; var pl = m.pl; pl.numb = false; pl.p = Vector2(o.x + 31.0, o.back()); pl.prev = pl.p; pl.v = Vector2.ZERO; pl.ground = true; pl.face = 1.0; m.place.wake_a = 1.0; m.place.wake_b = 1.0

# ------------------------------------------------------------------ the eye: wide. On the whale all of it, in the storm a step nearer to what comes
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; var o = s.whale; var x: float = p.x + m.lead * 0.8 + 3.0; var z := 23.0 + clampf(pl.speed() - 9.0, 0, 16) * 0.30; var y := p.y + 1.4
	if m.mode == "title": var u: float = m.started; return Vector3(446.0 + maxf(0.0, 1.78 - asp) * 9.0 + sin(u * 0.13) * 0.8, 5.2 + sin(u * 0.17) * 0.4, 37.0)
	if pl.a and not pl.a.foe: x = lerpf(x, pl.a.p.x + 3.0, 0.30); y = lerpf(y, pl.a.p.y - 3.2, 0.42)
	var ride := 0.0; if o.st in ["wait", "ride", "call"] and p.x > o.x - 10.0 and p.x < o.x + 54.0: ride = 1.0
	if o.st in ["leap", "dive", "rise", "come"] and absf(p.x - o.x - 23.0) < 50.0: ride = 1.0
	eye_k = lerpf(eye_k, ride, 0.03)
	if eye_k > 0.01: x = lerpf(x, clampf(p.x + 5.0, o.x + 14.0, o.x + 47.0), eye_k * 0.8); y = lerpf(y, maxf(p.y * (0.5 if o.st != "leap" else 0.85) + o.y * (0.5 if o.st != "leap" else 0.15) + 3.4, 4.6), eye_k); z = lerpf(z, 36.0, eye_k)
	if p.x > 1000.0 and p.y > 50.0: x = lerpf(p.x, 1026.0, 0.50); y = 68.6 + (p.y - 62.0) * 0.12; z = 34.0
	if pl.a and not pl.a.foe and m.mode == "play": y = maxf(y, pl.a.p.y + 4.4 - z * tn)
	if s.over: var u := smoothstep(0.0, 4.0, s.end_t); x = lerpf(x, 1026.0, u); y = lerpf(y, 72.0, u); z = lerpf(z, 40.0, u)
	if m.hud.touch and m.mode == "play": y -= 1.1
	var h := z * tn; y = clampf(y, p.y + 3.4 - h, p.y - (4.6 if m.hud.touch else 2.6) + h); x = clampf(x, p.x + 3.0 - h * asp, p.x - 5.0 + h * asp); y = maxf(y, s.sea(p.x) + h * 0.42 if eye_k < 0.5 else y); return Vector3(x, y, z)

# ------------------------------------------------------------------ the story: he pulls the stars out of the sky, one is left
func intro(real: float) -> void:
	var was: float = m.intro; m.intro = maxf(0.0, was - real); var at := func(q: float) -> bool: return was > INTRO - q and m.intro <= INTRO - q
	var t: float = INTRO - m.intro; var P = m.place; P.theft = clampf((t - 1.3) / 4.4, 0, 1)
	if at.call(0.4): m.sfx.play("whirl", -12, 0.6)
	for i in 9: if at.call(1.5 + i * 0.42): m.sfx.play("snap", -13 + i * 0.6, 0.9 + 0.07 * i); m.sfx.play("glint", -15, 1.5 - 0.09 * i); m.shake(0.08)
	if at.call(1.0): m.hud.tale("THE KING STOLE THE STARS", 3.4)
	if at.call(5.4): m.sfx.play("let_go", -5, 0.5); m.sfx.play("wind", -9, 0.5); P.wake_a = 0.72; P.wake_b = 0.06; P.wave = 0.0; P.wave_p = Vector2(8, 20)
	if at.call(5.1): m.hud.tale("YOU ARE THE LAST THREAD OF THE SKY", 2.6)
	if at.call(7.9): m.hud.tale("GIVE THEM BACK", 1.9); m.sfx.play("glint", -4, 0.8); P.wake_a = 0.06; P.wake_b = _wake(); P.wave = 0.0; P.wave_p = Vector2(16, 9.5)
	if m.intro <= 0: done()
func done() -> void: m.place.theft = 0.0; m.place.wake_a = _wake(); m.place.wake_b = _wake(); if m.place.wave > 60: m.place.wave = 999.0
func open_eye() -> Vector3:
	var u := smoothstep(0.40, 0.76, 1.0 - m.intro / INTRO); return Vector3(2.0, 22.0, 44.0).lerp(Vector3(-2.0, 2.6, 23.0), u)

# ------------------------------------------------------------------ what is said, and where
func look() -> Dictionary:      # the one sign on the thing itself
	var pl = m.pl; var p: Vector2 = pl.p; var k: Dictionary = m.prefs.known; var n := func(q: String, c: int) -> bool: return k.get(q, 0) < c
	for c in s.crows: if c.st in ["tell", "dive"] and n.call("s_crow", 3): return {"k": "hit", "say": "HIT", "at": c.p + Vector2(0, 1.2)}
	for q in s.stars: if q.cage and absf(q.an.p.x - p.x) < 9.0 and n.call("s_cage", 2): return {"k": "hit", "say": "BREAK IT", "at": q.an.p + Vector2(0, 1.6)}
	for h in s.hooks: if h.st == "tell" and h.k == "low" and h.x - p.x < 9.0 and n.call("s_hook", 3): return {"k": "jump", "say": "JUMP", "at": p + Vector2(0, 2.4), "go": h.x - p.x < 5.0}
	if p.x > 1002.0 and not s.over: for q in s.knots: if not q.cut and (q.i < 2 or s.cuts() == 2) and n.call("s_knot", 3): return {"k": "hit", "say": "CUT", "at": q.r.get_center() + Vector2(0, 1.6)}
	for c in s.comets: if c.st == "wait" and c.a.distance_to(p) < 13.0 and n.call("s_comet", 2): return {"k": "thread", "say": "HOLD", "at": c.a + Vector2(0, 1.7)}
	if pl.a and pl.a.kind == "star" and n.call("s_let", 3): var good: bool = pl.v.x > 3.0 and p.x > pl.a.p.x + 0.8 and pl.v.y > 0.5; return {"k": "thread", "say": "LET GO" if good else "HOLD", "at": p + Vector2(0, 2.5), "go": good}
	if n.call("s_star", 4) and pl.a == null and p.x > 3.0:
		var best = null; for q in s.stars: if q.an.on and q.an.p.x > p.x + 0.5 and q.an.p.x - p.x < 13.0 and (best == null or q.an.p.x < best.p.x): best = q.an
		if best: return {"k": "thread", "say": "HOLD", "at": best.p + Vector2(0, 1.7)}
	return {}
func hint() -> String:
	var p: Vector2 = m.pl.p; if p.x < 3.0 and m.prefs.known.get("s_star", 0) < 2: return "s_run"
	return ""
var HINT := {"s_run": ["RUN AND JUMP OFF THE ROOF", "A D and %jump. Then HOLD %thread at a star", "then hold THREAD at a star", "A / cross, then hold R2 at a star"]}
func learn(k: String) -> void: m._learn(k)
func say(t: String, c := PALE) -> void: m.hud.say(t, c)

# ------------------------------------------------------------------ what happens. true = main.gd has nothing to add
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place
	match e.type:
		"star":
			learn("s_star"); var n: int = s.stars.filter(func(q): return q.g == e.g and q.lit).size(); S_.play("glint", -4, 0.75 + 0.11 * n); S_.play("gold", -11, 0.9 + 0.08 * n); B.flash(p, 3.6, PALE); B.ring(p, 2.6, GOLD, 0.35, 0.10); B.ring(p, 4.6, PINK, 0.5, 0.05); B.sparks(p, Vector2.ZERO, 16, 12, GOLD); K.light(p, GOLD, 5.0, 0.4); m.shake(0.12); m.buzz(14)
			P.wake_b = maxf(P.wake_b, _wake()); for i in 10: var a := TAU * i / 10.0; B.put("spark", p, Vector2(cos(a), sin(a)) * (7.0 + 4.0 * (i % 2)), 0.6, 0.10, GOLD if i % 2 else PINK, 2.0, 1.6, 0.2)
		"whole":
			S_.play("unbound", -1, 1.0); S_.play("gold", -3, 0.8); S_.play("sling", -8, 0.7); P.bloom(p, _wake()); m.slow = minf(m.slow, 0.45); m.stop = maxf(m.stop, 0.05); m.shake(0.35); say(e.name, GOLD); B.ring(p, 9.0, GOLD, 0.8, 0.12); B.ring(p, 14.0, CYAN, 1.0, 0.06); m.buzz(30)
			for q in s.stars: if q.g == e.g: B.sparks(q.an.p, Vector2.UP, 12, 13, PALE); B.flash(q.an.p, 3.0, GOLD)
		"cage": learn("s_cage"); S_.play("smash", -3, 1.2); S_.play("clang", -5, 1.2); m.stop = maxf(m.stop, 0.06); m.shake(0.4); B.sparks(p, Vector2.ZERO, 22, 16, Color("FFD35C")); B.ring(p, 2.8, GOLD, 0.3, 0.12)
		"sheet": S_.play("stitch", -7, 0.7); for i in 6: B.put("dust", p + Vector2(randf() * 5 - 2.5, 0.4), Vector2(randf() * 2 - 1, -1.5), 0.6, 0.6, Color(1.0, 0.8, 0.9, 0.35), 3, 1)
		"comet": learn("s_comet"); S_.play("sling", -3, 0.75); S_.play("whirl", -5, 1.3); S_.play("catch", -5); m.shake(0.35); m.slow = minf(m.slow, 0.7); B.ring(p, 3.4, PALE, 0.35, 0.12); B.sparks(p, Vector2(-1, -0.4), 24, 14, GOLD); m.buzz(20); m.hud.pop(Vector3(p.x, p.y + 1.8, 1), "HOLD ON", GOLD, 40)
		"comet_end": S_.play("boom", -13, 1.6); B.flash(p, 5.0, PALE); B.sparks(p, Vector2.ZERO, 30, 17, GOLD); B.ring(p, 5.0, PINK, 0.5, 0.08); m.shake(0.2)
		"whale":
			S_.play("horns", -5, 0.42); S_.play("steam", -5, 0.6); S_.play("boom", -9, 0.5); m.shake(0.7); P.splash(p.x); _spray(p, 40, 17.0); if not said.has("whale"): say("THE WHALE", Color("9FE8FF")); said["whale"] = true
		"ride": S_.play("horns", -9, 0.55); P.bloom(p, P.wake_b + 0.06); m.shake(0.2); m.hud.pop(Vector3(p.x, p.y + 2.4, 1), "RUN ON ITS BACK", Color("9FE8FF"), 38)
		"call": S_.play("horns", -4, 0.62 if e.what == "dive" else 0.8); say("IT DIVES! TO THE STARS" if e.what == "dive" else "IT JUMPS! HOLD ON", GOLD if e.what == "leap" else CYAN); m.shake(0.25)
		"dive": S_.play("steam", -4, 0.5); S_.play("boom", -8, 0.45); P.splash(p.x + 10); _spray(p + Vector2(0, -2), 44, 14.0); m.shake(0.6)
		"leap": S_.play("sling", -2, 0.5); S_.play("steam", -5, 0.7); S_.play("horns", -5, 0.9); P.splash(p.x); _spray(Vector2(p.x, -7), 60, 24.0); m.shake(0.8); m.slow = minf(m.slow, 0.55)
		"thrown": S_.play("unbound", -3, 1.1); S_.play("dash", -3, 0.6); B.ring(p, 4.0, CYAN, 0.4, 0.10); m.shake(0.4); m.fling_t = 0.8
		"toss":
			S_.play("spring", -3, 0.6); S_.play("steam", -9, 1.2); P.splash(p.x); _spray(p, 26, 15.0); m.shake(0.35); m.hud.pop(Vector3(p.x + 2, p.y + 4.0, 1), "UP YOU GO", Color("9FE8FF"), 34)
		"storm": S_.play("roar", -5, 0.55); S_.play("boom", -4, 0.6); m.shake(0.8); P.struck(1.0); say("THE STORM! RUN", RED); m.buzz(50)
		"crows": S_.play("reel", -9, 1.6); S_.play("growl", -13, 2.0); said["crows"] = true
		"crow_tell": S_.play("spit", -9, 1.7); S_.play("ui", -8, 1.5)
		"crow_dive": S_.play("swing", -8, 1.5)
		"crow_down":
			learn("s_crow"); S_.play("splinter", -5, 1.3); S_.play("hit", -7, 1.3); m.stop = maxf(m.stop, 0.05); m.shake(0.22, e.d * 0.2); B.sparks(p, e.d, 14, 13, PINK); B.flash(p, 2.2, PALE); K.debris(p, 8, 9, Color(0.10, 0.05, 0.20), 0.2, e.d, 0.26); if e.n > 1: m.hud.pop(Vector3(p.x, p.y + 1.2, 1), "x%d" % e.n, GOLD, 34 + 4 * mini(e.n, 8))
			for i in 9: B.put("dust", p, Vector2.from_angle(randf() * TAU) * (2 + randf() * 5), 0.8, 0.45, Color(0.10, 0.06, 0.22, 0.8), 5, 1.4)
		"bolt_tell": S_.play("fizz", -7, 1.4)
		"bolt_hit": S_.play("boom", -7, 1.35); S_.play("crash", -10, 1.5); P.struck(1.0); m.shake(0.45); B.sparks(p, Vector2.UP, 20, 16, Color("C8A0FF")); B.flash(p, 4.5, Color("E8D8FF")); K.light(p, Color("B890FF"), 7.0, 0.25)
		"hook_tell": S_.play("chain", -9, 1.2)
		"hook_clear": learn("s_hook"); S_.play("slip", -9, 1.0 + 0.06 * minf(e.n, 8)); B.sparks(e.at + Vector2(0, 1.2), Vector2(-1, 0.4), 7, 10, GOLD); m.hud.pop(Vector3(p.x - 1.6, p.y + 1.2, 1), "CLEAN" if e.n < 2 else "CLEAN x%d" % e.n, GOLD, 28 + 2 * mini(e.n, 8)); m.buzz(9)
		"knot": S_.play("heavy", -4, 1.0); S_.play("creak", -5, 0.8); m.stop = maxf(m.stop, 0.05); m.shake(0.3, e.d * 0.2); B.sparks(p, -e.d, 14, 14, Color("FF8090"))
		"knot_cut":
			learn("s_knot"); S_.play("snap", 0, 0.7); S_.play("unbound", -4, 0.8 + 0.15 * e.n); m.stop = maxf(m.stop, 0.10); m.slow = minf(m.slow, 0.40); m.shake(0.7); B.ring(p, 5.0, GOLD, 0.5, 0.14); B.flash(p, 5.0, PALE); B.sparks(p, Vector2.ZERO, 34, 18, Color("FF8090")); K.light(p, GOLD, 7.0, 0.5); P.bloom(p, minf(1.0, P.wake_b + 0.08)); if e.n < 3: say(["ONE CORD", "TWO CORDS"][e.n - 1], GOLD)
		"free":
			S_.play("boom", -2, 0.7); S_.play("unbound", 0, 0.6); S_.play("gold", -1, 0.6); S_.play("horns", -3, 0.7); m.stop = maxf(m.stop, 0.18); m.slow = 0.22; m.shake(1.0); P.free_t = 0.0; P.bloom(p, 1.0); P.struck(1.0); m.buzz(80); m.new_best = false
			for i in 60: var a := randf() * TAU; B.put("spark", p, Vector2(cos(a), sin(a)) * (8 + randf() * 22), 1.2 + randf(), 0.12, [GOLD, PINK, CYAN, PALE][i % 4], 1.5, 1.0, randf() * 2 - 1)
			for i in 4: B.ring(p, 8.0 + 8.0 * i, [PALE, GOLD, PINK, CYAN][i], 0.7 + 0.3 * i, 0.08)
			won()
		_: return false
	return true
func _spray(p: Vector2, n: int, v: float) -> void: for i in n: var a := PI * (0.15 + 0.7 * randf()); m.bits.put("spark", p + Vector2(randf() * 8 - 4, 0), Vector2(cos(a) * v * 0.7, sin(a) * v) * (0.4 + 0.7 * randf()), 0.9 + randf() * 0.5, 0.13, [Color("9FF0FF"), Color("E8FBFF"), Color("8FA8FF")][i % 3], 18, 0.4, randf() * 4 - 2)
func won() -> void:
	m.mode = "win"; m.win_t = -4.2; m.final_t = 0.0; end_t = 0.0; m.prefs.sky = maxi(m.prefs.sky, 2); m.prefs.far_sky = 0; m.prefs.sky_lit = maxi(m.prefs.sky_lit, s.lit()); var b: float = m.best(); m.new_best = m.from == 0 and not m.eased and (b <= 0 or m.clock < b); if m.new_best: m.prefs.times[m._race_of()] = m.clock
	m.prefs.write()
## behind the curtain: the places one after the other, so that nothing is drawn for the first time while he flies
func behind(n: int) -> Vector2: var c := Vector2([1026, 760, 480, 640, 160, 300, 60, 8][clampi(n, 0, 7)], [66, 4, 10, 8, 8, 8, 8, 8][clampi(n, 0, 7)]); m.cam.position = Vector3(c.x, c.y, 36); return c
## once a frame: what flies in the air without anybody
func breathe(dt: float) -> void:
	if dt <= 0: return
	var pl = m.pl; var B = m.bits; var c: Vector3 = m.cam.position; var o = s.whale
	if randf() < 0.5: B.put("spark", Vector2(c.x + randf() * 50 - 22, c.y + randf() * 24 - 12), Vector2(-0.6, 0.3 + randf() * 0.5), 2.4, 0.055, [GOLD, PALE, PINK, CYAN][randi() % 4] * 0.9, -0.1, 0.1, -3.0 + randf() * 4)
	if o.st in ["ride", "call"] and o.v > 4.0: for i in 2: B.put("spark", Vector2(o.x + 46 + randf() * 4, o.y - 5.6 + randf() * 2), Vector2(o.v * 0.4 + randf() * 4, 4 + randf() * 6), 0.8, 0.12, Color("BDF6FF"), 15, 0.4, 3.0 + randf() * 2)
	if s.storm.on and s.gap(pl) < 34.0 and randf() < 0.7: B.put("spark", Vector2(s.storm.x + randf() * 2, c.y + randf() * 24 - 12), Vector2(5 + randf() * 9, randf() * 4 - 2), 0.7, 0.10, Color("B050FF"), 0, 1.0, 1.0)
	if s.storm.on and randf() < 0.012: m.place.struck(0.8); m.sfx.play("boom", -20 + 8 * smoothstep(40.0, 12.0, s.gap(pl)), 0.7)
	if o.st in ["wait", "ride"] and randf() < 0.0016: m.sfx.play("horns", -15, 0.45 + randf() * 0.1)
	if m.mode == "win" and randf() < 0.4: var q := Vector2(c.x + randf() * 70 - 35, c.y + 8 + randf() * 14); B.sparks(q, Vector2.ZERO, 8, 9, [GOLD, PINK, CYAN][randi() % 3]); B.flash(q, 1.6, PALE)
