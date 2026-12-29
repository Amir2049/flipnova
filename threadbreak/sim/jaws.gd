extends RefCounted
# HIS SHEARS (12.0): giant shears of SEVER that run in the city and close on whatever is between them: him, his thread, SEVER's own men, and the red ropes that hold things. Owned by sim/way.gd (`jaws`). Render-free, fixed steps. Design: docs/2026-12-29-his-shears.md
#   beat   closes again and again in a steady time       hunt   runs on a rail after whoever is near, stops over him, trembles, closes where he STOOD       ride   as beat, but its pin moves (`with`)
#   nothing but the moment of closing hurts: open, trembling and closed blades are harmless
const T := preload("res://sim/tune.gd")
const SHUT := 0.10; const HOLD := 0.42; const BACK := 0.55; const RUN := 8.0; const NEAR := 0.6; const TELL := [0.95, 0.75, 0.60]; const REST := [1.1, 0.8, 0.55]
class Jaw:
	var id := 0; var p := Vector2.ZERO; var d := Vector2(0, -1); var len := 11.0; var a := deg_to_rad(11.0); var k := "beat"; var every := 2.6; var off := 0.0; var rail := Vector2.ZERO; var on := true; var st := "open"; var t := 0.0; var clock := 0.0; var home := Vector2.ZERO; var shuts := 0; var tag := ""; var big := 1.0; var after := 0.0
	## is this point between its blades?
	func inside(q: Vector2, pad := 0.0) -> bool:
		var r := q - p; var u := r.dot(d); if u < 0.6 or u > len + pad: return false
		return absf(r.cross(d)) < u * tan(a) + pad
	func wide(u: float) -> float: return u * tan(a)
	## how far open: 1 open, 0 closed (for the picture)
	func gape() -> float: return 1.0 if st in ["open", "tell"] else 1.0 - t / SHUT if st == "shut" else 0.0 if st == "hold" else t / BACK
	func tip() -> Vector2: return p + d * len
class Cord:
	var a: Vector2; var b: Vector2; var what := ""; var on := true; var t := 9.0; var at := Vector2.ZERO
var w; var list := []; var cords := []; var ids := 0
func clear() -> void: list.clear(); cords.clear()
func put(o: Dictionary) -> Jaw:
	var q := Jaw.new(); ids += 1; q.id = ids; q.p = o.p; q.home = o.p; q.len = o.len; q.a = deg_to_rad(o.get("a", 11.0)); q.k = o.k; q.every = o.get("every", 2.6); q.off = o.get("off", 0.0); q.rail = o.get("rail", Vector2.ZERO); q.d = o.get("d", Vector2(0, -1)); q.tag = o.get("tag", ""); q.on = o.get("on", true); q.clock = q.off; q.after = REST[w.ease]; list.append(q); return q
func cord(a: Vector2, b: Vector2, what: String) -> Cord: var c := Cord.new(); c.a = a; c.b = b; c.what = what; cords.append(c); return c
func tell(q: Jaw = null) -> float: return TELL[w.ease] * (1.25 if q and q.k == "hunt" else 1.0)      # whom it follows it warns longer
func find(tag: String): for q in list: if q.tag == tag: return q
func rope(what: String): for c in cords: if c.what == what: return c
## s until it closes the next time; far away for one that waits for somebody
func next(q: Jaw) -> float:
	if not q.on: return INF
	if q.st == "tell": return maxf(0.0, tell(q) - q.t)
	if q.k in ["hunt", "once"]: return INF
	return maxf(0.0, q.every - q.clock) if q.st == "open" else q.every - q.clock
func tick(dt: float, pl) -> void:
	for c in cords: c.t += dt
	for q in list:
		if not q.on: continue
		q.t += dt; q.clock += dt; match q.st:
			"open":
				if q.k == "hunt": _hunt(q, dt, pl)
				elif q.k != "once" and q.clock >= q.every - tell(): _go(q, "tell")
			"tell": if q.t >= tell(q): _go(q, "shut"); q.clock = 0.0; q.shuts += 1; _bite(q, pl)
			"shut": if q.t >= SHUT: _go(q, "hold")
			"hold": if q.t >= HOLD: _go(q, "back")
			"back": if q.t >= BACK: _go(q, "open")
func _go(q: Jaw, st: String) -> void:
	q.st = st; q.t = 0.0; if st in ["tell", "shut", "back"]: w.emit("jaw_" + st, {"p": q.p + q.d * q.len * 0.7, "j": q})
func snap(q: Jaw) -> void: if q.st == "open": _go(q, "tell")
func _hunt(q: Jaw, dt: float, pl) -> void:
	q.after = maxf(0.0, q.after - dt); if pl == null or pl.dead: return
	var x: float = pl.p.x; var there: bool = x > q.rail.x - 2.0 and x < q.rail.y + 2.0 and pl.p.y < q.p.y and pl.p.y > q.p.y - q.len - 1.6; var to := clampf(x, q.rail.x, q.rail.y) if there else q.home.x
	q.p.x = move_toward(q.p.x, to, RUN * dt * (1.0 if there else 0.4)); if there and pl.ground and absf(q.p.x - x) < NEAR + (1.4 if x > q.rail.y or x < q.rail.x else 0.0) and q.after <= 0.0: q.after = REST[w.ease]; _go(q, "tell")
## it closes: once, on everything that is there now
func _bite(q: Jaw, pl) -> void:
	for c in cords: if c.on: for i in 25: var e: Vector2 = c.a.lerp(c.b, i / 24.0); if q.inside(e, 0.25): c.on = false; c.t = 0.0; c.at = e; w.emit("cord", {"p": e, "c": c, "what": c.what, "j": q}); break
	for z in w.puppets.list.duplicate(): if z.up() and q.inside(z.p, 0.4): w.puppets._fell(z, "jaws", z.p)
	if pl == null or pl.dead: return
	if q.inside(pl.p, 0.22) or q.inside(pl.p - Vector2(0, T.HY * 0.8), 0.15): pl.hurt(Vector2(q.p.x + (0.4 if pl.p.x < q.p.x else -0.4), pl.p.y), "jaws")
	elif pl.a and pl.zip_t <= 0.0 and Geometry2D.segment_intersects_segment(pl.p, pl.a.p, q.p + q.d * 0.8, q.tip()) != null: var at = Geometry2D.segment_intersects_segment(pl.p, pl.a.p, q.p + q.d * 0.8, q.tip()); var was = pl.a; pl._lost(); was.cool = 0.5; w.emit("thread_cut", {"p": at, "a": was.p})
