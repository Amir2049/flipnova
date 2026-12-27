extends RefCounted
# THE GREAT GEAR OF THE HALL. What it moves can be seen and used: a crank with the middle ring on it, two winches, two balconies that are lifts. A switch in the floor on either side makes it run fast for a while.
#   stopped (nobody is there, or it is choked) -> slow -> FAST -> rests -> slow. After every run it turns the other way round
#   a switch goes down when something falls on it or rolls over it, or when he LANDS on it; who only runs across does not touch it
const RUN := 8.0; const REST := 4.0; const CHOKED := 5.0
const SLOW := 0.12; const FAST := 2.3; const CRANK := 1.4      # rad/s, m
const LIFT := 5.0; const EVERY := 4.4; const HOME := 3.0       # m up and down, s for one way there and back, m/s back to where it belongs
const PULL := 9.0                                              # m/s a winch winds while it runs fast
var w; var st := "stopped"; var t := 0.0; var a := PI / 2; var dir := 1.0; var c := Vector2.ZERO; var u := 0.0
var pads := []; var lifts := []; var ring; var winches := []; var was_ground := true; var runs := 0
func build() -> void:
	var r: Rect2 = w.ARENA; var y: float = r.position.y; c = Vector2(r.get_center().x, y + 11.0)
	for x in [179.0, 211.0]: pads.append({"x0": x - 0.9, "x1": x + 0.9, "y": y, "down": 0.0})
	for s in w.solids: if s.kind == "thin" and r.has_point(s.r.position): lifts.append({"s": s, "y0": s.r.end.y})
	for q in w.anchors: if q.wind > 0: winches.append(q)
	for q in w.anchors: if absf(q.p.x - c.x) < 0.1: ring = q
	reset()
func reset() -> void:
	st = "stopped"; t = 0; a = PI / 2; dir = 1.0; u = 0; was_ground = true; _winches(w.ties.CAN.winch.wind)
	for p in pads: p.down = 0.0
	for l in lifts: l.s.r.position.y = l.y0 - l.s.r.size.y; l.s.d = Vector2.ZERO
	if ring: ring.p = c + Vector2(0, CRANK); ring.v = Vector2.ZERO
func _winches(v: float) -> void:
	for q in winches: q.wind = v
	for l in w.ties.lines: if l.a.wind + l.b.wind > 0: l.rate = v
func start(why: String, p: Vector2) -> bool:
	if st != "slow" and st != "stopped" or not w.has("gear") or t > 0: return false
	st = "fast"; t = RUN; runs += 1; _winches(PULL); w.emit("gear", {"p": p, "why": why}); w.ties.also("gear", p); return true
## a thread on a fast winch has snapped
func choke(p: Vector2) -> void: if st == "fast": st = "stopped"; t = CHOKED; _winches(w.ties.CAN.winch.wind); w.emit("gear_choke", {"p": p})
func tick(dt: float) -> void:
	var up: bool = w.ties.b != null and w.ties.b.on; t = maxf(0, t - dt)
	if not up: st = "stopped"; t = 0
	elif st == "stopped" and t <= 0: st = "slow"
	elif st == "rest" and t <= 0: st = "slow"; dir = -dir
	elif st == "fast" and t <= 0: st = "rest"; t = REST; _winches(w.ties.CAN.winch.wind); w.emit("gear_rest", {"p": c})
	var speed := FAST if st == "fast" else SLOW if st in ["slow", "rest"] else 0.0; a = fposmod(a + dir * speed * dt, TAU)
	if ring: var to := c + Vector2(cos(a), sin(a)) * CRANK; ring.v = (to - ring.p) / dt; ring.p = to
	if st == "fast": u += dt
	for l in lifts:
		var y1: float = l.y0 + LIFT * 0.5 * (1.0 - cos(TAU * u / EVERY)) if st == "fast" else move_toward(l.s.r.end.y, l.y0, HOME * dt); if st != "fast": u = 0.0
		l.s.d = Vector2(0, y1 - l.s.r.end.y); l.s.r.position.y += l.s.d.y
	# who is on the switches?
	var me = w.me; var landed: bool = me != null and me.ground and not was_ground; if me: was_ground = me.ground
	for p in pads:
		var on := false; if landed and me.p.x > p.x0 and me.p.x < p.x1 and absf(me.p.y - 0.72 - p.y) < 0.2: on = true
		for q in w.ties.things: if not q.hang and not q.rise and q.by > 0 and q.p.x > p.x0 - 0.3 and q.p.x < p.x1 + 0.3 and q.p.y - q.half.y < p.y + 0.12: on = true
		if on and up: start("him" if landed else "thing", Vector2((p.x0 + p.x1) / 2, p.y))
		p.down = move_toward(p.down, 1.0 if st == "fast" else 0.0, 6 * dt)
