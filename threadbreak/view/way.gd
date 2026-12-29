extends RefCounted
# THE WAY TO HIM as main.gd plays it (12.0): the eye, what is said, sounds and sparks. Rules: sim/way.gd, picture: view/way_place.gd. Owned by view/rift.gd
const T := preload("res://sim/tune.gd"); const W := preload("res://sim/way.gd"); const Court := preload("res://view/court.gd"); const RED := Color("FF3A54"); const CYAN := Color("5CF0FF"); const GOLD := Color("FFD35C"); const PALE := Color("E8ECF8")
const PUP := ["pup_tell", "pup_lock", "pup_go", "pup_land", "snare", "whirl_hit", "hurl", "slam", "reel_in", "tossed", "taken", "mate_swing", "mate_gone", "stitch", "draw", "reel_back", "meteor", "splat", "floored", "ring_out", "pup_hit", "pup_down", "pup_break", "cleared"]
const NAMES := ["THE CITY", "HIS MEN", "THE VIEW", "THE FALLING TOWER", "BEHIND HIS LINE", "HIS SHADOW", "THE LAST ROOFS"]
var r; var m; var s; var way; var small; var calm_y := 0.0; var view_t := 9.0; var here := -1
func setup(rift) -> void: r = rift; m = r.m; s = r.s; way = s.way; small = Court.new(); small.m = m
func fresh() -> void: calm_y = m.pl.p.y; view_t = 9.0
# ------------------------------------------------------------------ the eye: he, what comes, and the city
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; if pl.ground or absf(p.y - calm_y) > 3.2: calm_y = p.y
	var z := 21.0 + clampf(pl.speed() - 10.0, 0.0, 14.0) * 0.22; var x: float = p.x + m.lead + 2.6; var y := calm_y + 2.7
	if pl.a and not pl.a.foe: x = lerpf(x, pl.a.p.x + 2.0, 0.3); y = lerpf(y, pl.a.p.y - 4.4, 0.4); z += 2.0
	if way.falling: x += 2.2; y += 1.0; z += 4.0
	elif p.x > -431.0 and p.x < -400.0: y += 3.2; z += 8.0      # here one stands and looks
	var near = null; for q in m.w.puppets.alive(): if absf(q.p.x - p.x) < 17.0 and absf(q.p.y - p.y) < 10.0 and (near == null or absf(q.p.x - p.x) < absf(near.p.x - p.x)): near = q
	if near and not way.falling: x = lerpf(x, (p.x + near.p.x) * 0.5, 0.55); z += clampf(absf(near.p.x - p.x) - 8.0, 0.0, 6.0) * 0.5
	if m.hud.touch: y -= 0.9
	var h := z * tn; return Vector3(clampf(x, p.x + 4.0 - h * asp, p.x - 4.0 + h * asp), clampf(y, p.y + 3.0 - h, p.y - 3.0 + h), z)
## the first seconds: the city in the evening, he cuts a tower of it, and there you are
func film(cam: Camera3D, t: float) -> void:
	var p := Vector3(m.pl.p.x, m.pl.p.y, 0); var q: Vector3 = m.place.way_.SPOTS[0][2]
	if t < 2.5: var u := t / 2.5; r._look(cam, q + Vector3(-7.0 + 3.0 * u, -0.6 + 0.8 * u, 15.0 - 2.0 * u), q + Vector3(1.4, 1.0, 0.0), 0.05 - 0.05 * u)
	else: var u := smoothstep(0.0, 1.0, (t - 2.5) / 2.1); var a := Vector3(p.x - 5.5, p.y + 0.6, 7.5); var e: Vector3 = eye(tan(deg_to_rad(18)), m.get_viewport().get_visible_rect().size.aspect()); r._look(cam, a.lerp(e, u), (p + Vector3(7.0, 2.6, -9.0)).lerp(Vector3(e.x, e.y - e.z * 0.035, 0.0), u))
func intro(real: float) -> void:
	var S_ = m.sfx; var P = m.place; var was: float = m.intro; m.intro = maxf(0.0, was - real); var L: float = r.INTRO; var at := func(q: float) -> bool: return was > L - q and m.intro <= L - q
	if at.call(0.05): m.hud.tale("THE KING HAD ONE LAST HAND", 2.0)
	if at.call(1.5): var q: Vector3 = P.way_.SPOTS[0][2]; var d := Vector2(1.0, 0.24).normalized(); P.him.cut(); P.cut_city(Vector2(m.cam.position.x + 6.0, m.cam.position.y + 2.0), d, 3); r.sheet.cut(m.cam, Vector2(q.x + 4.0, q.y), d, 0.02, 0.3); S_.play("cut", -8, 0.8); S_.soon("crumble", 0.25, -12.0, 0.8); m.shake(0.25)
	if at.call(2.7): m.hud.tale("SEVER. HE CUTS WHAT YOU TIE", 1.9)
	if m.intro <= 0.0: r.done()
# ------------------------------------------------------------------ what is said: one thing at a time, on the thing, gone once he has done it
func look() -> Dictionary:
	var pl = m.pl; var p: Vector2 = pl.p; var k: Dictionary = m.prefs.known; var n := func(a: String, c: int) -> bool: return k.get(a, 0) < c
	if n.call("way_run", 1):
		if p.x > W.CHECKS[0][0] + 6.0: r.learn("way_run")
		else: return {"k": "move", "say": "RUN", "at": p + Vector2(0, 2.7)}
	var small_: String = m._small(); if small_ in ["p_red", "p_star"]: return _sign(small_)
	if way.shade: return {}
	if pl.a and pl.zip_t <= 0 and pl.lift_t <= 0 and n.call("thread", 5): var good: bool = pl.v.x > 3.0 and p.x > pl.a.p.x + 0.8 and pl.v.y > 0.5; return {"k": "thread", "say": "LET GO" if good else "HOLD", "at": p + Vector2(0, 2.5), "go": good}
	if pl.a == null and n.call("thread", 4): for q in way.rings: if q.on and q.p.x > p.x + 1.0 and q.p.x < p.x + 13.0 and (not pl.ground or q.p.x - p.x < 9.5): return {"k": "thread", "say": "HOLD", "at": q.p + Vector2(0, 1.7), "go": not pl.ground}
	if pl.ground and n.call("way_jump", 3): for i in W.ROOFS.size() - 1: var e: float = W.ROOFS[i][1]; if e > p.x - 0.3 and e - p.x < 6.0 and absf(W.ROOFS[i][2] - p.y) < 3.0: return {"k": "jump", "say": "JUMP", "at": Vector2(e, W.ROOFS[i][2] + 3.0)}
	return _sign(small_) if small_ != "" else {}
func _sign(k: String) -> Dictionary:
	var G = m.guide; if not G.SAY.has(k): return {}
	var at = G._where(k); return {"k": G.SAY[k][0], "say": G.SAY[k][1], "at": at, "go": k == "p_star"} if at != null else {}
func hint() -> String: return ""
# ------------------------------------------------------------------ what happens
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place
	if e.type in PUP: return small.event(e)
	match e.type:
		"jump": if m.pl.p.x < -600.0: r.learn("way_jump")
		"far_cut":      # somewhere behind the houses he cuts, and a tower comes down
			P.him.cut(); P.cut_city(p, Vector2(1.0, -0.22).normalized(), 3); r.sheet.cut(m.cam, Vector2(m.cam.position.x, m.cam.position.y + 5.0), Vector2(1.0, -0.22).normalized(), 0.018, 0.3); S_.play("cut", -8, 0.75); S_.soon("crumble", 0.3, -8.0, 0.75); m.shake(0.3)
		"bridge": S_.play("crumble", -2, 0.95); S_.play("clang", -6, 0.6); m.shake(0.6); B.dust(p, 16, 8.0, 1.6, Color(0.7, 0.75, 0.85, 0.5)); K.debris(p, 12, 11, Color("8C94A4"), 0.7, Vector2.UP, 0.34); m.hud.tale("SWING", 1.2)
		"view": view_t = 0.0; m.hud.tale("ALL OF THIS WAS SEWN TOGETHER ONCE", 2.4)
		"tower_go":
			P.him.cut(); var d := Vector2(1.0, 0.35).normalized(); r.sheet.cut(m.cam, Vector2(p.x + 6.0, p.y + 4.0), d, 0.05, 0.45); r.sheet.impact(0.05); S_.play("cut", 0, 0.7); S_.soon("rip", 0.12, -4.0, 0.7); S_.soon("crumble", 0.35, 0.0, 0.62); S_.soon("boom", 0.5, -4.0, 0.8); m.shake(0.9); m.buzz(60); m.hud.say("RUN", RED)
		"tower_bit": S_.play("crumble", -7, 0.85 + randf() * 0.2); S_.play("stomp", -9, 0.7); m.shake(0.45); B.dust(p, 14, 9.0, 1.8, Color(0.62, 0.66, 0.76, 0.5)); K.debris(p, 9, 11, Color("7E8798"), 0.3, Vector2(0.5, 1.0), 0.40); m.buzz(16)
		"tower_end": S_.play("boom", 0, 0.62); S_.play("crumble", 0, 0.5); m.shake(1.0); m.buzz(90); for i in 5: B.dust(p + Vector2(-6.0 - 2.0 * i, -1.0 + i), 10, 9.0, 2.4, Color(0.62, 0.66, 0.76, 0.5))
		"gate": S_.play("cut_tell", -4, 0.8); S_.soon("sever", 0.2, -10.0, 0.9); m.shake(0.35); m.hud.tale("HIS MEN", 1.3)
		"wave": if e.n > 1: S_.play("snip", -9, 0.8)
		"gate_open": S_.play("snap", -3, 0.9); S_.soon("unbound", 0.05, -9.0); B.ring(p, 4.0, CYAN, 0.4, 0.10); m.slow = minf(m.slow, 0.6)
		"shade": S_.quiet(0.35); S_.soon("sever", 0.25, -4.0, 0.8); m.hud.tale("HIS SHADOW. IT CUTS LIKE HE DOES", 2.0); P.him.snap = 0.0; m.shake(0.3)
		"shade_down": S_.big("mega", -3, 1.1); S_.soon("rip", 0.1, -6.0, 0.9); m.stop = maxf(m.stop, 0.14); m.slow = minf(m.slow, 0.4); m.shake(0.7); B.ring(p, 6.0, RED, 0.5, 0.10); B.dust(p, 24, 9.0, 1.5, Color(0.08, 0.06, 0.12, 0.6)); K.debris(p, 14, 12, Color("16141E"), 0.0, Vector2.UP, 0.4); m.hud.tale("NOW HE KNOWS YOU", 2.0)
		"arrive": S_.quiet(0.3); m.hud.tale("THERE HE IS", 1.8)
		"toss": if e.get("soft", false): S_.play("catch", -5, 0.9); S_.play("reel", -9, 1.2)
		else: S_.play("stomp", -3, 0.8); m.shake(0.7); B.dust(p, 14, 9.0, 1.4, Color(0.62, 0.66, 0.76, 0.5))
		_: return false
	return e.type != "jump"
