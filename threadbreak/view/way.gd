extends RefCounted
# THE WAY TO HIM as main.gd plays it (12.0): the eye, the button that lights up when it is needed, sounds and sparks. Rules: sim/way.gd, sim/jaws.gd; picture: view/way_place.gd. Owned by view/rift.gd
const T := preload("res://sim/tune.gd"); const W := preload("res://sim/way.gd"); const Court := preload("res://view/court.gd"); const RED := Color("FF3A54"); const CYAN := Color("5CF0FF"); const GOLD := Color("FFD35C"); const PALE := Color("E8ECF8"); const STONE := Color("B8C0CE")
const PUP := ["pup_tell", "pup_lock", "pup_go", "pup_land", "snare", "whirl_hit", "hurl", "slam", "reel_in", "tossed", "taken", "mate_swing", "mate_gone", "stitch", "draw", "reel_back", "meteor", "splat", "floored", "ring_out", "pup_hit", "pup_down", "pup_break", "cleared"]
const NAMES := ["THE ROOFS", "BETWEEN THE BLADES", "THE ROPE", "HIS SHADOW", "THE TOWER", "THE VIEW", "THE LAST ROOF"]
var r; var m; var s; var way; var small; var calm_y := 0.0; var view_t := 9.0; var here := -1; var zoom := 0.0; var pull := Vector2.ZERO
func setup(rift) -> void: r = rift; m = r.m; s = r.s; way = s.way; small = Court.new(); small.m = m
func fresh() -> void: calm_y = m.pl.p.y; view_t = 9.0; zoom = 0.0; pull = Vector2.ZERO
# ------------------------------------------------------------------ the eye: he, what hangs over him, and where it goes on
func eye(tn: float, asp: float) -> Vector3:
	var pl = m.pl; var p: Vector2 = pl.p; if pl.ground or absf(p.y - calm_y) > 3.2: calm_y = p.y
	var z := 21.5 + clampf(pl.speed() - 10.0, 0.0, 14.0) * 0.18; var x: float = p.x + m.lead + 2.6; var y := calm_y + 2.8; var up: bool = p.x > -128.5 and p.x < -87.0 and way.beaten and way.ride < 0.0
	if pl.a and not pl.a.foe: x = lerpf(x, pl.a.p.x + (0.0 if up else 2.0), 0.3); y = lerpf(y, pl.a.p.y - 4.4, 0.4); z += 2.0
	if up: x = lerpf(p.x + m.lead * 0.3, -108.0, 0.62); y += 0.9; z = 24.5      # in the tower it hangs in the middle and looks up
	if way.falling: y += 0.8; z += 1.5
	if way.stop == 14 and not way.falling: x += 7.0; z += 7.0; y += 1.0      # here one stands and looks
	if way.ride >= 0.0 and way.ride < W.RIDE.t + W.RIDE.wait: var k: float = smoothstep(0.0, 0.12, way.ride_u()) * (1.0 - smoothstep(0.88, 1.0, way.ride_u())); z = lerpf(25.0, 33.0, k); x = p.x + 5.0 * k + 1.0; y = p.y + 2.8 - 5.5 * k
	for q in way.jaws.list: if q.on and q.k == "hunt" and absf(q.p.x - p.x) < 12.0 and p.y < q.p.y and p.y > q.p.y - q.len - 2.0 and way.ride < 0.0: y = maxf(y, lerpf(p.y, q.p.y, 0.46)); z = maxf(z, 24.0)
	if way.stop == 6 and not way.cuts.has("bridge"): x = maxf(x, lerpf(p.x, -128.0, 0.36)); z = maxf(z, 26.0)      # the rope, and what hangs on it, in one picture
	var near = null; for q in m.w.puppets.alive(): if absf(q.p.x - p.x) < 17.0 and absf(q.p.y - p.y) < 6.0 and (near == null or absf(q.p.x - p.x) < absf(near.p.x - p.x)): near = q
	if near and not way.falling: x = lerpf(x, (p.x + near.p.x) * 0.5, 0.5); z += clampf(absf(near.p.x - p.x) - 8.0, 0.0, 6.0) * 0.5
	if m.hud.touch: y -= 0.9
	var h := z * tn; return Vector3(clampf(x, p.x + 4.0 - h * asp, p.x - 4.0 + h * asp), clampf(y, p.y + 3.0 - h, p.y - 3.0 + h), z)
## the first seconds: the city in the sun, he cuts a tower of it, and there you are
func film(cam: Camera3D, t: float) -> void:
	var p := Vector3(m.pl.p.x, m.pl.p.y, 0); var q: Vector3 = m.place.way_.SPOTS[0][4]
	if t < 2.5: var u := t / 2.5; r._look(cam, q + Vector3(-7.0 + 3.0 * u, -0.6 + 0.8 * u, 15.0 - 2.0 * u), q + Vector3(1.4, 1.0, 0.0), 0.05 - 0.05 * u)
	else: var u := smoothstep(0.0, 1.0, (t - 2.5) / 2.1); var a := Vector3(p.x - 3.6, p.y + 0.5, 6.2); var e: Vector3 = eye(tan(deg_to_rad(18)), m.get_viewport().get_visible_rect().size.aspect()); r._look(cam, a.lerp(e, u), (p + Vector3(5.0, 1.6, -7.0)).lerp(Vector3(e.x, e.y - e.z * 0.035, 0.0), u))
func intro(real: float) -> void:
	var S_ = m.sfx; var P = m.place; var was: float = m.intro; m.intro = maxf(0.0, was - real); var L: float = r.INTRO; var at := func(q: float) -> bool: return was > L - q and m.intro <= L - q
	if at.call(1.3): var q: Vector3 = P.way_.SPOTS[0][4]; var d := Vector2(1.0, 0.24).normalized(); P.him.cut(); P.cut_city(Vector2(m.cam.position.x + 6.0, m.cam.position.y + 2.0), d, 3); r.sheet.cut(m.cam, Vector2(q.x + 4.0, q.y), d, 0.02, 0.3); S_.play("cut", -8, 0.8); S_.soon("crumble", 0.25, -12.0, 0.8); m.shake(0.25)
	if at.call(1.9): m.hud.tale("SEVER CUTS WHATEVER YOU TIE", 2.0)
	if m.intro <= 0.0: r.done()
# ------------------------------------------------------------------ no signs in the picture: the button itself lights up while it is needed, until he knows it
func look() -> Dictionary:
	var pl = m.pl; var p: Vector2 = pl.p; var k: Dictionary = m.prefs.known; var n := func(a: String, c: int) -> bool: return k.get(a, 0) < c
	if way.shade: return {}
	if n.call("way_run", 1):
		if p.x > W.CHECKS[0][0] + 6.0: r.learn("way_run")
		else: return {"k": "move", "say": "", "at": p}
	if pl.a and pl.zip_t <= 0 and pl.lift_t <= 0 and n.call("thread", 6): return {"k": "thread", "say": "", "at": p, "go": pl.v.x > 3.0 and p.x > pl.a.p.x + 0.8 and pl.v.y > 0.5}
	if pl.a == null and not pl.ground and pl.aim and n.call("thread", 6): return {"k": "thread", "say": "", "at": p, "go": true}
	for q in way.jaws.list: if q.on and q.st == "tell" and q.t > way.jaws.tell(q) * 0.45 and q.inside(p, 0.6) and pl.ground and n.call("way_jaw", 6): return {"k": "dash", "say": "", "at": p, "go": true}
	if pl.ground and n.call("way_jump", 4) and pl.ground_s: var e: float = pl.ground_s.r.end.x; if e - p.x < 3.0 and e - p.x > -0.3: return {"k": "jump", "say": "", "at": p, "go": e - p.x < 1.4}
	return {}
func hint() -> String: return ""
# ------------------------------------------------------------------ what happens
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S_ = m.sfx; var B = m.bits; var K = m.marks; var P = m.place; var far: float = p.distance_to(m.pl.p)
	if e.type in PUP: return small.event(e)
	match e.type:
		"jump": if m.pl.p.x < -230.0: r.learn("way_jump")
		"jaw_tell": if far < 22.0: S_.play("cut_tell", -6.0 - far * 0.4, 0.72 + 0.1 * float(e.j.k == "beat"))
		"jaw_shut":
			if far > 26.0: return true
			S_.play("cut", -4.0 - far * 0.5, 0.66 + 0.06 * randf()); S_.soon("clang", 0.02, -7.0 - far * 0.5, 0.55); m.shake(clampf(0.42 - far * 0.022, 0.0, 0.42)); if far < 7.0: m.buzz(22)
			var t: Vector2 = e.j.tip(); B.burst(t, 10, 9.0, Color("FFE0D8"), 0.05, 0.35, 12) if B.has_method("burst") else null; if m.w.floor_under(t.x, t.y + 1.0) > t.y - 1.2: B.dust(t, 8, 6.0, 0.9, Color(0.85, 0.88, 0.94, 0.5)); K.debris(t, 5, 8, STONE, 0.3, Vector2.UP, 0.24)
			if far < 4.5: r.learn("way_jaw")
		"cord": S_.play("snap", -2, 0.7); S_.soon("rip", 0.03, -8.0, 1.1); m.slow = minf(m.slow, 0.45); B.ring(p, 3.0, RED, 0.35, 0.08); m.buzz(30)
		"thread_cut": S_.play("snap", 0, 1.1); B.ring(p, 2.4, CYAN, 0.3, 0.08); m.shake(0.3); m.buzz(30)
		"load": S_.play("stomp", -2, 0.7); S_.soon("wood", 0.02, -6.0, 0.7); m.shake(0.45); B.dust(p, 14, 8.0, 1.2, Color(0.85, 0.88, 0.94, 0.5)); K.debris(p, 6, 9, STONE, 0.2, Vector2.UP, 0.3)
		"bridge": S_.play("boom", -4, 0.8); S_.soon("clang", 0.02, -3.0, 0.5); m.shake(0.8); m.buzz(50); for i in 3: B.dust(p + Vector2(6.0 * i - 1.0, 0), 10, 8.0, 1.5, Color(0.85, 0.88, 0.94, 0.5))
		"bridge_gone": S_.play("crumble", -2, 0.8); m.shake(0.4)
		"lift": S_.play("clang", -3, 0.6); S_.soon("reel", 0.05, -4.0, 0.7); m.shake(0.35)
		"lift_top": S_.play("clang", -5, 0.8); m.shake(0.25); B.dust(p, 6, 5.0, 0.8, Color(0.85, 0.88, 0.94, 0.4))
		"hoist": S_.play("reel", -3, 1.0); S_.soon("clang", 0.0, -9.0, 0.9)
		"weight": S_.play("boom", -1, 0.7); S_.soon("crumble", 0.04, -4.0, 0.8); m.shake(1.0); m.buzz(70); m.stop = maxf(m.stop, 0.08); for i in 3: B.dust(p + Vector2(3.0 * (i - 1), 0), 12, 10.0, 1.6, Color(0.85, 0.88, 0.94, 0.55)); K.debris(p, 14, 12, STONE, 0.2, Vector2.UP, 0.36)
		"view": view_t = 0.0; S_.quiet(0.8); m.hud.tale("THERE HE STANDS", 2.4)
		"tower_go": P.him.cut(); var d := Vector2(1.0, 0.12).normalized(); r.sheet.cut(m.cam, Vector2(-108.0, 25.0), d, 0.04, 0.4); r.sheet.impact(0.05); S_.play("cut", 0, 0.7); S_.soon("rip", 0.12, -4.0, 0.7); S_.soon("crumble", 0.3, 0.0, 0.62); S_.soon("boom", 0.45, -4.0, 0.8); m.shake(0.9); m.buzz(60)
		"storey": S_.play("cut", -7, 0.9); S_.soon("crumble", 0.06, -5.0, 0.8 + randf() * 0.2); m.shake(0.45); r.sheet.cut(m.cam, p, Vector2(1.0, 0.1 - 0.2 * randf()).normalized(), 0.02, 0.25); B.dust(p, 12, 9.0, 1.6, Color(0.85, 0.88, 0.94, 0.5)); K.debris(p, 9, 11, STONE, 0.3, Vector2(0.2, 0.6), 0.40); m.buzz(16)
		"top": S_.quiet(0.25)
		"top_go": P.him.cut(); S_.play("sever", 0, 0.8); S_.soon("rip", 0.1, -2.0, 0.6); S_.soon("boom", 0.5, 0.0, 0.7); S_.soon("crumble", 0.8, 0.0, 0.5); r.sheet.impact(0.06); m.stop = maxf(m.stop, 0.10); m.shake(1.0); m.buzz(90)
		"top_end": S_.play("boom", 0, 0.62); S_.play("crumble", 0, 0.5); m.shake(1.0); m.buzz(90); for i in 6: B.dust(p + Vector2(4.0 * (i - 3), -0.4), 10, 10.0, 2.2, Color(0.85, 0.88, 0.94, 0.55)); K.debris(p, 16, 13, STONE, 0.2, Vector2.UP, 0.4)
		"shade": S_.quiet(0.35); S_.soon("sever", 0.25, -4.0, 0.8); m.hud.tale("HIS SHADOW", 1.6); P.him.snap = 0.0; m.shake(0.3)
		"shade_down": S_.big("mega", -3, 1.1); S_.soon("rip", 0.1, -6.0, 0.9); m.stop = maxf(m.stop, 0.14); m.slow = minf(m.slow, 0.4); m.shake(0.7); B.ring(p, 6.0, RED, 0.5, 0.10); B.dust(p, 24, 9.0, 1.5, Color(0.08, 0.06, 0.12, 0.6)); K.debris(p, 14, 12, Color("16141E"), 0.0, Vector2.UP, 0.4)
		"arrive": S_.quiet(0.3)
		"toss": if e.get("soft", false): S_.play("catch", -5, 0.9); S_.play("reel", -9, 1.2)
		else: S_.play("stomp", -3, 0.8); m.shake(0.7); B.dust(p, 14, 9.0, 1.4, Color(0.85, 0.88, 0.94, 0.5))
		_: return false
	return e.type != "jump"
