extends RefCounted
# THE WAY TO HIM (12.0): roofs from x -354, one tower up from x -128, and down onto SEVER's roof on the top of it. Owned by sim/duel.gd (`way`). Render-free, fixed steps. Design: docs/2026-12-29-his-shears.md
#   on      he is on the way: SEVER is a figure far off, the small ones (sim/puppets.gd), the living thread (sim/weave.gd) and his shears (sim/jaws.gd) work, sim/duel.gd `at` stays 0
#   shade   his shadow fights with the first strokes of sim/blade.gd in the hall of the tower
#   still   the duel has begun, SEVER waits until you come
const T := preload("res://sim/tune.gd"); const Jaws := preload("res://sim/jaws.gd")
## the beats: outside they begin at x, in the tower (from the hall up) at y
const BEATS := [{"k": "roofs", "type": "teach", "loud": 0.12, "x": -354.0}, {"k": "beat", "type": "teach", "loud": 0.3, "x": -267.0}, {"k": "thread", "type": "test", "loud": 0.5, "x": -240.0}, {"k": "men", "type": "test", "loud": 0.55, "x": -202.0}, {"k": "rope", "type": "teach", "loud": 0.3, "x": -170.0}, {"k": "shade", "type": "test", "loud": 0.8, "x": -120.0, "y": 0.0},
	{"k": "lift", "type": "teach", "loud": 0.35, "y": 0.0}, {"k": "up", "type": "test", "loud": 0.5, "y": 19.0}, {"k": "weight", "type": "test", "loud": 0.6, "y": 26.0}, {"k": "view", "type": "rest", "loud": 0.1, "y": 30.0}, {"k": "storeys", "type": "test", "loud": 0.9, "y": 31.5}, {"k": "ride", "type": "test", "loud": 1.0, "y": 53.0}, {"k": "quiet", "type": "rest", "loud": 0.1, "x": -46.0}, {"k": "sever", "type": "climax", "loud": 1.0, "x": -20.0}]
## the road in its order: [name, x0, x1, y, kind, rings he may take to get there]. roof: a house under it; floor, slab: in the tower; the others move or fall
const ROAD := [["r0", -354.0, -326.0, 0.0, "roof", []], ["r1", -321.8, -305.0, 1.0, "roof", []], ["r2", -290.0, -267.0, 0.5, "roof", [0]], ["load", -270.8, -267.2, 2.7, "load", []], ["r3", -267.0, -240.0, 4.8, "roof", []], ["r4", -202.0, -174.0, 2.0, "roof", [1, 2, 3]], ["r5", -169.8, -142.0, 2.0, "roof", []], ["bridge", -142.0, -128.0, 2.0, "bridge", []], ["hall", -128.0, -88.0, 2.0, "roof", []], ["lift", -100.0, -93.0, 2.35, "lift", []],
	["f1", -128.0, -102.0, 20.0, "floor", []], ["p1", -128.0, -123.0, 22.2, "slab", []], ["p2", -120.5, -115.0, 24.4, "slab", []], ["f2", -109.5, -88.0, 26.5, "floor", [4]], ["f3", -128.0, -113.0, 30.5, "floor", [5]], ["q1", -102.0, -94.0, 42.0, "slab", [6]], ["q2", -92.5, -87.0, 44.2, "slab", []], ["q3", -101.0, -95.0, 46.4, "slab", []], ["q4", -122.0, -114.0, 47.2, "slab", [7]], ["q5", -128.0, -122.8, 49.3, "slab", []], ["q6", -122.4, -116.5, 51.4, "slab", []], ["top", -113.5, -92.0, 53.5, "top", []], ["last", -45.0, -24.5, 2.5, "roof", []]]
const RINGS := [[-298.0, 10.8], [-233.0, 14.5], [-221.5, 15.0], [-210.0, 14.0], [-112.3, 33.5], [-108.5, 37.0], [-108.5, 39.2], [-108.0, 52.2]]
const BLOCKS := [[-338.0, -335.6, 0.0, 1.2], [-314.0, -311.0, 1.0, 2.4]]
const CHECKS := [[-350.0, 0.0], [-264.0, 4.8], [-167.0, 2.0], [-125.0, 2.0], [-104.5, 20.0], [-126.0, 30.5], [-43.0, 2.5]]
const HOIST := {"ring": 6, "to": 50.4, "v": 12.0}      # the ring that goes up with whoever hangs on it
const WHO := [[-202.0, -174.0, 2.0, [["sword", -186.0], ["sword", -181.0]]]]
const UPSTAIRS := [["shield", -95.0], ["sword", -91.5]]; const WEIGHT := {"x0": -98.0, "x1": -90.5, "y": 34.5, "h": 2.2}
const SHADE := {"name": "HIS SHADOW", "x0": -127.0, "x1": -89.0, "floor": [[-128, -88, 2]], "rings": [], "start": [-122.0, 2.0], "him": [-104.0, 2.72], "hp": 230.0, "does": []}
const HP := [170.0, 230.0, 290.0]; const FAR := Vector2(-2000, -200)
const FRONT := {"from": 23.0, "v": [1.4, 1.8, 2.6], "back": 15.0, "top": 47.0}
const RIDE := {"to": Vector2(-67.5, 2.6), "wait": 0.9, "t": 5.4}
const LIFT_V := 12.0
var s; var w; var jaws := Jaws.new(); var on := false; var shade := false; var still := false; var beaten := false; var road := {}; var order := []; var rings := []; var roofs := []; var blocks := []; var hall; var stop := 0; var time := 0.0; var cuts := {}; var falling := false; var front := -99.0; var caught := 0.0; var gap := 0; var gap_n := 0
var bridge_t := -1.0; var load_t := -1.0; var weight_t := -1.0; var free := false; var ride := -1.0; var up := false; var stood = null
func setup(duel) -> void:
	s = duel; w = duel.w; jaws.w = w
	for q in ROAD:
		var deep: float = {"roof": 40.0, "load": 2.2, "bridge": 0.7, "lift": 0.35, "floor": 0.8, "slab": 0.4, "top": 0.9}[q[4]]; var b = w.box(q[1], q[2], q[3] - deep, q[3], "thin" if q[4] in ["slab", "bridge"] else "solid"); road[q[0]] = b; order.append(b); if q[4] == "roof": roofs.append(b)
	hall = road.hall; for q in BLOCKS: blocks.append(w.box(q[0], q[1], q[2], q[3], "solid"))
	for q in RINGS: rings.append(w.anchor(q[0], q[1]))
	for q in CHECKS: w.checks.append(Vector2(q[0], q[1]))
func place() -> Dictionary: return SHADE
# ------------------------------------------------------------------ he begins at checkpoint k of the way
func enter(k: int) -> void:
	on = true; shade = false; still = false; beaten = k > 3; time = 0.0; cuts = {}; falling = false; front = FRONT.from; caught = 0.0; gap = -1; gap_n = 0; stood = null; ride = -1.0; up = false; free = k > 3; stop = [0, 4, 6, 8, 10, 14, 22][k]
	for i in order.size(): order[i].on = true; order[i].shake = 0.0; order[i].d = Vector2.ZERO; _at(order[i], Vector2(ROAD[i][1], ROAD[i][3]))
	load_t = 9.0 if k > 0 else -1.0; bridge_t = 9.0 if k > 2 else -1.0; weight_t = 9.0 if k > 4 else -1.0; road.load.on = k > 0; road.bridge.on = k > 2; for i in rings.size(): rings[i].p = Vector2(RINGS[i][0], RINGS[i][1]); rings[i].v = Vector2.ZERO; rings[i].cool = 0.0
	jaws.clear(); jaws.put({"tag": "first", "p": Vector2(-257.0, 17.0), "d": Vector2.LEFT, "len": 13.0, "a": 9.0, "k": "once", "on": k < 1}); jaws.put({"tag": "beat", "p": Vector2(-252.0, 16.3), "len": 11.5, "a": 10.5, "k": "beat", "every": 2.9}); jaws.put({"tag": "air", "p": Vector2(-227.2, 23.0), "len": 17.5, "a": 8.0, "k": "beat", "every": 3.1, "off": 0.6}); jaws.put({"tag": "men", "p": Vector2(-189.5, 13.6), "len": 11.6, "a": 11.0, "k": "beat", "every": 3.0, "off": 1.0})
	jaws.put({"tag": "rope", "p": Vector2(-158.0, 13.5), "len": 11.5, "a": 11.0, "k": "hunt", "rail": Vector2(-165.0, -143.0), "on": k < 3}); jaws.put({"tag": "lift", "p": Vector2(-110.0, 13.5), "len": 11.5, "a": 11.0, "k": "hunt", "rail": Vector2(-112.0, -94.0), "on": k == 4}); jaws.put({"tag": "low", "p": Vector2(-113.0, 26.0), "len": 6.0, "a": 15.0, "k": "beat", "every": 2.7}); jaws.put({"tag": "weight", "p": Vector2(-103.0, 34.2), "len": 7.7, "a": 13.0, "k": "hunt", "rail": Vector2(-104.5, -92.0), "on": false})
	jaws.put({"tag": "high", "p": Vector2(-111.2, 60.0), "len": 16.0, "a": 7.0, "k": "beat", "every": 3.2, "on": false}); jaws.put({"tag": "mast", "p": Vector2(-104.0, 68.0), "len": 14.2, "a": 11.0, "k": "hunt", "rail": Vector2(-108.0, -93.0), "on": false})
	if k < 1: jaws.cord(Vector2(-269.0, 13.0), Vector2(-269.0, 23.0), "load")
	if k < 3: jaws.cord(Vector2(-144.6, 2.0), Vector2(-128.4, 15.6), "bridge")
	if k < 4: jaws.cord(Vector2(-101.0, 2.0), Vector2(-101.0, 19.5), "lift")
	if k < 5: jaws.cord(Vector2(-99.4, 26.5), Vector2(-99.4, 37.0), "weight")
	if k < 6: jaws.cord(Vector2(-98.0, 53.5), Vector2(-98.0, 68.0), "mast")
	if k == 6: _land()
	w.puppets.clear(); w.puppets.groups.clear(); for q in WHO: w.puppets.groups.append({"q": q, "awake": false, "done": k > 1})
	away()
func _at(b, to: Vector2) -> void: b.r.position = Vector2(to.x, to.y - b.r.size.y)
func leave() -> void: on = false; shade = false; still = false; w.puppets.clear(); w.puppets.groups.clear(); jaws.clear()
func away() -> void: var h = s.him; h.p = FAR; h.st = "far"; h.t = 0.0; h.v = Vector2.ZERO; s.lines.clear(); s.plan.clear(); s.arm.fresh(); s.pos = 0.0; s.gift = 0.0; s.ended = false
func reached(k: int, pl) -> bool:
	if not on or shade or not pl.ground: return false
	match k:
		4: return beaten and pl.p.y > 20.0 and pl.p.x > -128.5
		5: return pl.p.y > 30.8 and pl.p.x > -128.5 and pl.p.x < -88.0
		6: return ride >= RIDE.t + RIDE.wait and pl.p.x > -45.5
	return pl.p.x > CHECKS[k][0] - 0.5 and (k < 3 or cuts.has("bridge"))
## in which beat he is
func beat() -> int:
	var p: Vector2 = s.pl_.p if s.pl_ else Vector2(-354, 0); if ride >= 0.0 and p.x < -46.0: return 11
	var k := 0; if p.x > -120.0 and p.x < -80.0:
		k = 5; if beaten: for i in range(6, 12): if p.y >= BEATS[i].y: k = i
		return k
	for i in BEATS.size(): if BEATS[i].has("x") and p.x >= BEATS[i].x: k = i
	return k
func loud() -> float: return float(BEATS[beat()].loud) if on else 1.0
## s until something can be met, and where
func ring() -> Array: return w.puppets.coming(s.pl_) if s.pl_ != null else [INF, Vector2.ZERO]
func goal() -> Dictionary: var i := mini(stop + 1, ROAD.size() - 1); return {"b": order[i], "k": ROAD[i][0], "rings": ROAD[i][5].map(func(q): return rings[q])}

func tick(dt: float, pl) -> void:
	time += dt; caught = maxf(0.0, caught - dt); if pl.ground and pl.ground_s in order: stood = pl.ground_s; stop = order.find(stood); up = up or stop >= 15
	for i in range(4, 8): rings[i].on = (i > 5) == (stop >= 14 or falling) and (i > 5 or (i == 5) == (stop == 13))      # never two that could be meant
	_things(dt, pl); jaws.tick(dt, pl); for e in w.events: if e.type == "cord" and e.t == w.time: _cut(e)
	_lift(dt, pl); _storeys(dt, pl); _ride(dt, pl); _fall(pl)
	if not beaten and not shade and pl.ground and pl.p.x > -119.0 and pl.p.x < -90.0 and pl.p.y < 4.0 and not pl.dead: _step_out()
	if pl.ground and pl.p.x > -19.8 and pl.p.x < -6.0: _arrive(pl)
func _once(k: String) -> bool:
	if cuts.has(k): return false
	cuts[k] = time; return true
## how far he has come, 0 to 1: along, up, and down again
func prog() -> float:
	var p: Vector2 = s.pl_.p if s.pl_ else Vector2(-354, 0); var d := clampf(p.x + 354.0, 0.0, 226.0); if ride >= 0.0 and p.x > -100.0: d = 278.0 + clampf((p.x + 100.0) / 80.0, 0.0, 1.0) * 80.0
	elif p.x > -128.0: d = 226.0 + clampf(p.y - 2.0, 0.0, 52.0)
	return clampf(d / 358.0, 0.0, 1.0)
# ------------------------------------------------------------------ what hangs on his ropes
func _cut(e: Dictionary) -> void:
	match e.what:
		"load": load_t = 0.0
		"bridge": bridge_t = 0.0; cuts["bridge"] = time
		"lift": free = true; w.emit("lift", {"p": Vector2(-96.5, 2.4)})
		"weight": weight_t = 0.0
		"mast": ride = 0.0; falling = false; road.top.shake = 1.0; for q in jaws.list: if q.tag in ["high", "mast"]: q.on = q.tag == "mast"
	if e.what == "mast": w.emit("top_go", {"p": e.p})
## how far a thing has fallen after t s
static func fallen_(t: float, h: float) -> float: return minf(h, 15.0 * t * t)
func _things(dt: float, pl) -> void:
	if pl.p.x > -291.0 and pl.p.y < 4.0 and _once("first"): jaws.snap(jaws.find("first"))
	if load_t >= 0.0 and not road.load.on: load_t += dt; if fallen_(load_t, 10.3) >= 10.3: road.load.on = true; w.emit("load", {"p": Vector2(-269.0, 0.6), "r": road.load.r}); if road.load.r.grow(0.3).has_point(pl.p): pl.p.x = -271.4
	if bridge_t >= 0.0 and not road.bridge.on: bridge_t += dt; if bridge_t >= 0.75: road.bridge.on = true; w.emit("bridge", {"p": Vector2(-140.0, 2.0), "r": road.bridge.r})
	if weight_t >= 0.0 and weight_t < 9.0:
		weight_t += dt; if fallen_(weight_t, 8.0) >= 8.0:
			weight_t = 9.0; for z in w.puppets.list.duplicate(): if z.up() and z.p.x > WEIGHT.x0 - 0.8 and z.p.x < WEIGHT.x1 + 0.8 and z.p.y > 20.0: w.puppets._fell(z, "weight", z.p)
			w.emit("weight", {"p": Vector2((WEIGHT.x0 + WEIGHT.x1) / 2, 26.5)}); if pl.p.x > WEIGHT.x0 and pl.p.x < WEIGHT.x1 and pl.p.y > 26.0 and pl.p.y < 29.0: pl.hurt(Vector2(WEIGHT.x0, pl.p.y), "weight")
	if beaten and stop == 13 and _once("upstairs"): jaws.find("weight").on = true; var n := 1 if w.ease == 0 else 2; for i in n: w.puppets.put(UPSTAIRS[i][0], UPSTAIRS[i][1], 26.5, -106.5, -88.5, 0.0)
	if stop == 14 and _once("view"): w.emit("view", {"p": pl.p}); if pl.hearts < pl.most: pl.hearts += 1
	# the ring that takes him up: a weight falls, he rises
	var r = rings[HOIST.ring]; var y0: float = RINGS[HOIST.ring][1]; if pl.a == r and r.p.y < HOIST.to:
		if r.v.y == 0.0: w.emit("hoist", {"p": r.p})
		r.v.y = minf(HOIST.v, r.v.y + 40.0 * dt); r.p.y = minf(HOIST.to, r.p.y + r.v.y * dt); if r.p.y >= HOIST.to: r.v.y = 0.0
	elif pl.a != r and r.p.y > y0 and pl.p.y < y0: r.v.y = 0.0; r.p.y = move_toward(r.p.y, y0, 9.0 * dt)
	elif pl.a != r: r.v.y = 0.0
func _lift(dt: float, pl) -> void:
	var b = road.lift; var y: float = b.r.end.y; var on_it: bool = pl.ground and pl.ground_s == b; b.d = Vector2.ZERO; if not free: return
	var to := 20.0 if on_it or pl.p.y > 14.0 else 2.35; var n := move_toward(y, to, LIFT_V * dt * clampf(absf(to - y) * 0.5 + 0.15, 0.0, 1.0) * clampf(absf(y - (2.35 if to > 10.0 else 20.0)) * 0.8 + 0.2, 0.0, 1.0)); b.d = Vector2(0, n - y); b.r.position.y += n - y
	if to > 10.0 and n >= 20.0 and y < 20.0: w.emit("lift_top", {"p": b.r.get_center()})
# ------------------------------------------------------------------ he cuts the tower away under him, storey by storey. Who is too slow pays a heart; who only missed a jump is flung up again (FIERCE: pays too)
func _storeys(dt: float, pl) -> void:
	if not falling:
		if ride < 0.0 and not cuts.has("mast_") and (stop == 14 and (not pl.ground or pl.p.x > -115.5) and pl.p.y > 30.0 and pl.p.x > -116.0 or stop >= 15 and stop < 21) and _once("tower"): falling = true; front = FRONT.from; jaws.find("high").on = true; w.emit("tower_go", {"p": Vector2(-108.0, 24.0)})
		return
	front = minf(maxf(front + FRONT.v[s.hard()] * dt, pl.p.y - FRONT.back), FRONT.top)
	for i in range(9, 21):
		var b = order[i]; if not b.on: continue
		var y: float = b.r.end.y; b.shake = clampf((front + 4.0 - y) / 4.0, 0.0, 1.0); if front > y: b.on = false; b.shake = 0.0; w.emit("storey", {"p": b.r.get_center(), "r": b.r, "i": i})
	if stop >= 21 and pl.ground and _once("up"): jaws.find("mast").on = true; jaws.find("high").on = false; w.emit("top", {"p": pl.p})
	if pl.p.y < front - 1.0 and caught <= 0.0 and not pl.dead and pl.flung <= 0.0:
		caught = 1.6; if (s.hard() == 2 or s.hard() == 1 and pl.v.y > -15.0) and pl.safe <= 0.0: pl.hurt(Vector2(pl.p.x - 1.0, front - 2.0), "tower")
		if not pl.dead: _toss(pl, _above(front + 4.0), 3.5)
func _above(y: float) -> Vector2:
	for i in range(15, 22): var b = order[i]; if b.on and b.r.end.y > y: return Vector2(b.r.get_center().x, b.r.end.y)
	return Vector2(-103.0, road.top.r.end.y)
# ------------------------------------------------------------------ the top comes down with him on it
static func ride_at(u: float) -> Vector2:      # u 0 to 1: where its left upper corner is
	var k := u * u * (1.9 - 0.9 * u); var e: Vector2 = RIDE.to; return Vector2(lerpf(-113.5, e.x, smoothstep(0.0, 1.0, u) * 0.55 + k * 0.45), lerpf(53.5, e.y, k))
func ride_u() -> float: return clampf((ride - RIDE.wait) / RIDE.t, 0.0, 1.0)
func _ride(dt: float, pl) -> void:
	var b = road.top; b.d = Vector2.ZERO; if ride < 0.0 or ride >= RIDE.t + RIDE.wait: return
	var was := ride_at(ride_u()); ride += dt; var now := ride_at(ride_u()); b.d = now - was; _at(b, now); if ride_u() > 0.0: b.shake = 0.3
	var q = jaws.find("mast"); q.p += b.d; q.home += b.d; q.rail += Vector2(b.d.x, b.d.x); if not pl.ground and pl.a == null and ride_u() > 0.0: pl.p += b.d      # in the air over it he falls with it
	if ride_u() > 0.86: q.on = false
	if pl.p.y < now.y - 5.0 and pl.lift_t <= 0.0 and not pl.dead: s.tosses += 1; pl.lift_to(ride_at(clampf(ride_u() + 0.55 / RIDE.t, 0.0, 1.0)) + Vector2(10.0, 0.0), false); w.emit("toss", {"p": pl.p, "n": 1, "soft": true})
	if ride >= RIDE.t + RIDE.wait: _land(); w.emit("top_end", {"p": Vector2(-56.0, 2.6)})
func _land() -> void: ride = RIDE.t + RIDE.wait + 0.01; _at(road.top, RIDE.to); road.top.d = Vector2.ZERO; road.top.shake = 0.0; for i in range(9, 21): order[i].on = false
# ------------------------------------------------------------------ his shadow
func _step_out() -> void:
	shade = true; if road.bridge.on: road.bridge.on = false; w.emit("bridge_gone", {"p": Vector2(-135.0, 2.0), "r": road.bridge.r})
	var h = s.him; h.p = Vector2(SHADE.him[0], SHADE.him[1]); h.v = Vector2.ZERO; h.HP = HP[s.hard()]; h.hp = h.HP; h.n = 0; h.st = "drift"; h.t = 0.0; h.until = 1.2; h.sent = false; s.arm.fresh(); s.pos = 0.0; s.par = 0.0; s.gift = 0.0; s.ended = false; s.knot = 0.0; w.emit("shade", {"p": h.p})
func fallen() -> void:
	shade = false; beaten = true; var at: Vector2 = s.him.p; away(); s.knot = 0.0; if s.pl_.hearts < s.pl_.most: s.pl_.hearts += 1
	jaws.find("lift").on = true; w.emit("shade_down", {"p": at})
# ------------------------------------------------------------------ and there he is
func _arrive(pl) -> void: leave(); s._enter(0); still = true; w.emit("arrive", {"p": pl.p, "him": s.him.p})
func waits(pl) -> void: if still and pl.p.x > -4.0: still = false; s.him.until = s.him.t + 0.35; w.emit("place", {"i": 0, "name": "SEVER", "p": pl.p})
# ------------------------------------------------------------------ a fall: his thread throws him back, the third time over the gap
func _fall(pl) -> void:
	if pl.dead or pl.lift_t > 0.0 or falling or pl.flung > 0.0 and pl.v.y > 0.0 or ride >= 0.0 and ride < RIDE.t + RIDE.wait: return
	var b = stood if stood else order[stop]; if pl.p.y > b.r.end.y - 8.5 or w.floor_under(pl.p.x, pl.p.y) > -50.0 and pl.p.x > -128.0 and pl.p.x < -88.0: return
	if gap == stop: gap_n += 1
	else: gap = stop; gap_n = 1
	if not b.on: b = hall if stop > 7 else order[6]
	var to := Vector2(clampf(pl.p.x, b.r.position.x + 1.2, b.r.end.x - 1.4), b.r.end.y); var over: bool = gap_n >= 3 and goal().b.on; if over: gap_n = 0; var g = goal().b; to = Vector2(clampf(to.x, g.r.position.x + 1.6, g.r.end.x - 1.6), g.r.end.y)
	s.tosses += 1; pl.stun = 0.0; pl.lift_to(to, over); w.emit("toss", {"p": pl.p, "n": gap_n, "soft": true})
func _toss(pl, to: Vector2, high: float) -> void: pl.a = null; pl.wv.drop(); pl.stun = 0.0; s.tosses += 1; pl.throw_to(to, high); pl.tossed = true; pl.rise_ok = true; w.emit("toss", {"p": pl.p, "n": gap_n})
