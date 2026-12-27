extends RefCounted
# BACKSTAGE: what moves on the way. Render-free, fixed steps. Plan: docs/action-progress.md
#   a CART is a counterweight on a rail, with an open wrist like the king's hand: it warns, it runs, it stops, it comes back. Caught, it carries; let go, he leaves it the way he points
#   BOARDS slide to and fro, a LIFT takes him up when its drum is struck (or whenever its stagehand turns it), the DESCENT goes down with him while the king reaches in
# With the king there are six blocks between the iron gate and the silence, SHIFT metres. Every one has a low way on which nothing can go wrong, and is a place to start again from.
const T := preload("res://sim/tune.gd")
const X0 := 122.0; const SHIFT := 310.0
const CART := {"wait": 0.7, "tell": 0.55, "v": 15.0, "acc": 34.0, "stop": 60.0, "rest": 1.3, "near": 13.0, "half": Vector2(1.15, 0.85), "ring": 3.4}
const LIFT := {"up": 5.2, "down": 4.0, "rest": 1.4, "turn": 1.8}
const DOWN := {"v": 1.15, "wait": 0.5}
const PULL := {"tell": 0.8, "v": 4.2, "by": 4.4, "stay": 9.0}      # HE PULLS THE SCENERY: s of warning, m/s, m, s up there
const PLAY := [[0.8, "clap"], [4.6, "chomp"], [8.3, "clap"]]      # the descent: when he reaches in, and with what
const GUEST := [3.0, 7.4]      # and when he lets one of his down on it (the second only when it is not CALM)
class Cart:
	var an; var p := Vector2.ZERO; var pp := Vector2.ZERO; var x0 := 0.0; var x1 := 0.0; var st := "wait"; var t := 0.0; var v := 0.0; var to := 1.0; var free := false      # free: goes by itself, does not wait for him
	func rect() -> Rect2: return Rect2(p - CART.half, CART.half * 2)
class Lift:
	var s; var y0 := 0.0; var y1 := 0.0; var st := "low"; var t := 0.0; var v := 0.0; var drum := Rect2(); var hand = null; var ours := false; var hurt_t := 0.0; var turn := 0.0      # ours: the drum was struck or its stagehand is gone, it goes when he stands on it
var w; var carts: Array = []; var boards: Array = []; var lifts: Array = []; var fall := {}; var rails := []; var on := false
var plates := []; var hall = null      # his hall: four plates; the middle two are pulled up by him, the winch at the side lets them down
var hand_ := {"asked": false, "done": false}; var wall = null

func _x(u: float) -> float: return X0 + u
func cart(x0: float, x1: float, y: float, free := false) -> Cart:
	var c := Cart.new(); c.x0 = x0; c.x1 = x1; c.p = Vector2(x0, y); c.pp = c.p; c.free = free; c.an = w.anchor(x0, y + CART.half.y + CART.ring); c.an.kind = "cart"; carts.append(c); return c
func board(x: float, y: float, l: float, amp: float, every: float, at: float) -> void:
	var s = w.box(x - l / 2, x + l / 2, y - 0.4, y, "thin"); boards.append({"s": s, "x": x, "amp": amp, "every": every, "at": at, "t": at})
func lift(x0: float, x1: float, y0: float, y1: float, drum: Vector2) -> Lift:
	var l := Lift.new(); l.y0 = y0; l.y1 = y1; l.s = w.box(x0, x1, y0 - 0.4, y0, "thin"); l.drum = Rect2(drum.x - 0.7, drum.y, 1.4, 1.7); lifts.append(l); return l
func _steps(list: Array) -> void: for q in list: w.box(_x(q[0]), _x(q[1]), q[2] - 0.4, q[2], "thin")
## one of each on the old way too, where they fit: another way over, never the only one
func build() -> void:
	cart(-380.5, -343.5, -30.5)                                  # the roofs: over the wide gap with three rings
	if w.king: _blocks()
func _blocks() -> void:
	on = true; var y := 4.0; w.box(X0, X0 + 0.6, -8, 13); var B := -8.0
	# 1  a counterweight goes over the gap, a ring hangs over it, and under it one can walk
	w.box(_x(0), _x(16), B, y); w.box(_x(16), _x(42), B, -2); _steps([[35.5, 38.7, 0.1], [38.8, 42, 2.1]]); w.anchor(_x(29), 12.4); cart(_x(11), _x(45), 7.6)
	# 2  a runner, then one that hangs over the next gap: hit it upwards, or take its string
	w.box(_x(42), _x(66), B, y); w.box(_x(66), _x(86), B, 0); _steps([[78.4, 81.8, 2.2], [82.2, 86, 4.4], [79.5, 84.6, 6.7]]); w.box(_x(86), _x(104), B, 9)
	# 3  boards that slide; the king's hand sweeps over them, under them it cannot reach
	w.box(_x(104), _x(150), B, 3); board(_x(110), 9, 6, 2.2, 5.0, 0.0); board(_x(122), 9, 6, 3.0, 5.6, 1.6); board(_x(134), 9, 6, 3.0, 5.2, 3.0); board(_x(145), 9, 5.5, 1.8, 4.6, 1.0); _steps([[142.6, 145.8, 5.1], [146.2, 150, 7.1]]); w.anchor(_x(128), 18.4)
	w.box(_x(150), _x(162), B, 9); _steps([[151, 155.4, 11.0], [154.6, 159.4, 13.0], [158.4, 164, 15.0]])
	# 4  two ropes to slide on, a moment to breathe
	w.box(_x(162), _x(232), B, y); rail(Vector2(_x(162), 14.7), Vector2(_x(193), 11.6)); rail(Vector2(_x(196.2), 9.8), Vector2(_x(225), 6.2))
	# 5  one with a shield, iron over its head, and a lift whose drum a stagehand turns
	w.box(_x(232), _x(264), B, y); cart(_x(236), _x(258), 7.6); w.box(_x(264), _x(272), B, 3.3); w.box(_x(272), _x(284), B, 18); lift(_x(264.05), _x(271.95), y, 18, Vector2(_x(261.0), y)); w.anchor(_x(250), 13.6)
	# 6  the stage goes down, and the king reaches in
	w.box(_x(284), _x(304), B, y - 0.45); wall = w.box(_x(304), _x(306), 8.6, 46); w.box(_x(304), _x(308), B, y); var s = w.box(_x(284.05), _x(303.95), 17.6, 18, "thin"); fall = {"s": s, "y0": 18.0, "y1": 4.0, "st": "up", "t": 0.0, "play": 0, "come": 0, "rings": [w.anchor(_x(289), 27.0), w.anchor(_x(299), 27.0)]}
	for a in fall.rings: a.kind = "end"
	w.checks.insert(14, Vector2(_x(3), y)); for q in [[50.0, y], [89.5, 9.0], [152.0, 9.0], [234.0, y], [275.0, 18.0]]: w.checks.insert(w.checks.size() - 2, Vector2(_x(q[0]), q[1]))
	w.hints.append_array([[_x(2), _x(40), "cart"], [_x(60), _x(84), "relay"], [_x(104), _x(148), "wrist"], [_x(152), _x(162), "rail"], [_x(236), _x(258), "shield"], [_x(258), _x(271), "drum"]])
func in_hall(o: float, y: float) -> void:
	plates = w.solids.filter(func(s): return s.kind == "thin" and s.r.position.x > o + 172.0); var l := Lift.new(); l.y0 = y + 6.8; l.y1 = l.y0 + PULL.by; l.s = plates[1]; l.drum = Rect2(o + 177.6, y, 1.4, 1.7); hall = l
## it takes nothing from him that he needs: the floor and the outer plates stay. Whoever stands on a middle plate is carried up to the rings
func pull() -> void: if hall and hall.st == "low": hall.st = "tell"; hall.t = 0.0; hall.v = 0.0; w.emit("pull", {"p": hall.s.r.get_center(), "for": PULL.tell})
func _hall(dt: float) -> void:
	var l: Lift = hall; l.t += dt; l.hurt_t = maxf(0, l.hurt_t - dt); var y: float = l.s.r.end.y
	match l.st:
		"low": l.v = 0.0
		"tell": if l.t > PULL.tell: l.st = "up"; l.t = 0.0; w.emit("pulled", {"p": l.s.r.get_center()})
		"up": l.v = move_toward(l.v, PULL.v, 12 * dt); if y >= l.y1: l.st = "high"; l.t = 0.0; l.v = 0.0; w.emit("lift_stop", {"p": l.s.r.get_center()})
		"high": if l.t > PULL.stay: l.st = "down"; l.t = 0.0
		"down": l.v = move_toward(l.v, -PULL.v, 12 * dt); if y <= l.y0: l.st = "low"; l.t = 0.0; l.v = 0.0
	var to: float = clampf(y + l.v * dt, l.y0, l.y1); l.turn += l.v * dt; for s in [plates[1], plates[2]]: s.d = Vector2(0, to - y); s.r.position.y = to - 0.4
## a rope that is always there: tight, and it is not one of his two
func rail(a: Vector2, b: Vector2) -> void: rails.append([w.ties.peg(a.x, a.y), w.ties.peg(b.x, b.y)]); _rope(rails[-1])
func _rope(q: Array) -> void: var l = w.ties.line(q[0], q[1]); l.keep = true; w.ties.lines.append(l)

func again(_k: int, x: float) -> void:
	for c in carts: c.st = "wait"; c.t = 0.0; c.v = 0.0; c.to = 1.0; c.p.x = c.x0; c.pp = c.p; _ring(c)
	for b in boards: b.t = b.at; _slide(b, 0.0)
	for l in lifts: l.st = "low"; l.t = 0.0; l.v = 0.0; l.ours = false; l.s.r.position.y = l.y0 - 0.4; l.s.d = Vector2.ZERO
	if hall: hall.st = "low"; hall.t = 0.0; hall.v = 0.0; for s in [plates[1], plates[2]]: s.r.position.y = hall.y0 - 0.4; s.d = Vector2.ZERO
	hand_ = {"asked": false, "done": x > _x(118)}; if not on: return
	for q in rails: if not w.ties.lines.any(func(l): return l.a == q[0]): _rope(q)
	fall.st = "up"; fall.t = 0.0; fall.play = 0; fall.come = 0; fall.s.r.position.y = fall.y0 - 0.4; fall.s.d = Vector2.ZERO; if x > _x(290): fall.st = "low"; fall.s.r.position.y = fall.y1 - 0.4; fall.play = PLAY.size()
	_ends(); if w.foe and w.foe.has_method("give_back"): w.foe.give_back()
func _ring(c: Cart) -> void: c.an.p = c.p + Vector2(0, CART.half.y + CART.ring); c.an.v = Vector2(c.v, 0); c.an.wrist = c.st in ["tell", "go"]; c.an.on = true
func _slide(b: Dictionary, dt: float) -> void:
	b.t += dt; var x: float = b.x + b.amp * sin(b.t * TAU / b.every); b.s.d = Vector2(x - b.s.r.size.x / 2 - b.s.r.position.x, 0) if dt > 0 else Vector2.ZERO; b.s.r.position.x = x - b.s.r.size.x / 2
func _ends() -> void: for a in fall.rings: a.p.y = fall.s.r.end.y + 9.0; a.v = fall.s.d / T.DT
func tick(dt: float, pl) -> void:
	for c in carts: _cart(c, dt, pl)
	for b in boards: _slide(b, dt)
	for l in lifts: _lift(l, dt, pl)
	if hall: _hall(dt)
	if on: _reach(pl); _fall(dt, pl)
## it waits where he comes from; it warns before it runs, and never hurts
func _cart(c: Cart, dt: float, pl) -> void:
	c.pp = c.p; c.t += dt; var held: bool = pl.a == c.an
	match c.st:
		"wait":
			c.v = 0.0; var here: bool = absf(pl.p.x - c.p.x) < CART.near and absf(pl.p.y - c.p.y) < 12.0
			if c.t > CART.wait and (here or c.free or c.to < 0): c.st = "tell"; c.t = 0.0; c.an.run += 1; if here: w.emit("cart", {"p": c.p, "d": c.to, "for": CART.tell})
		"tell": if c.t > CART.tell: c.st = "go"; c.t = 0.0; if absf(pl.p.x - c.p.x) < 24: w.emit("cart_go", {"p": c.p, "d": c.to})
		"go":
			var end: float = c.x1 if c.to > 0 else c.x0; var left: float = (end - c.p.x) * c.to; var most := minf(CART.v, sqrt(2.0 * CART.stop * maxf(left, 0.0)) + 0.3); c.v = c.to * minf(absf(c.v) + CART.acc * dt, most); c.p.x += c.v * dt
			if left <= absf(c.v) * dt + 0.02: c.p.x = end; c.v = 0.0; c.st = "rest"; c.t = 0.0; if absf(pl.p.x - c.p.x) < 24: w.emit("cart_stop", {"p": c.p, "d": c.to, "held": held})
		"rest": if c.t > CART.rest and not held: c.st = "wait"; c.t = 0.0; c.to = -c.to
	_ring(c)
func _lift(l: Lift, dt: float, pl) -> void:
	l.t += dt; l.hurt_t = maxf(0, l.hurt_t - dt); var y: float = l.s.r.end.y; var stands: bool = pl.ground and pl.ground_s == l.s; if l.hand != null and not l.hand.up(): l.hand = null; _ours(l, "hand")
	match l.st:
		"low": l.v = 0.0; if (stands and l.t > 0.25 if l.ours else l.t > LIFT.turn): _go(l, "up", pl)
		"up": l.v = move_toward(l.v, LIFT.up, 14 * dt); if y >= l.y1: _stop(l, "high", l.y1, pl)
		"high": l.v = 0.0; if l.t > LIFT.rest and not (stands and l.ours): _go(l, "down", pl)
		"down": l.v = move_toward(l.v, -LIFT.down, 12 * dt); if y <= l.y0: _stop(l, "low", l.y0, pl)
	var to: float = clampf(l.s.r.end.y + l.v * dt, l.y0, l.y1); l.s.d = Vector2(0, to - l.s.r.end.y); l.s.r.position.y = to - 0.4; l.turn += l.v * dt
func _go(l: Lift, k: String, pl) -> void: l.st = k; l.t = 0.0; l.v = 0.0; if absf(pl.p.x - l.s.r.get_center().x) < 24: w.emit("lift", {"p": l.s.r.get_center(), "k": k, "for": 0.0})
func _stop(l: Lift, k: String, _y: float, pl) -> void: l.st = k; l.t = 0.0; l.v = 0.0; if absf(pl.p.x - l.s.r.get_center().x) < 24: w.emit("lift_stop", {"p": l.s.r.get_center()})
func _ours(l: Lift, why: String) -> void: if not l.ours: l.ours = true; w.emit("ours", {"p": l.drum.get_center(), "why": why})
## what a blade can turn: the drum of a lift
func targets() -> Array: return (lifts + ([hall] if hall and hall.st in ["tell", "up", "high"] else [])).map(func(l): return {"r": l.drum, "what": l, "foe": true, "part": "drum", "v": Vector2.ZERO})
func struck(l: Lift, _o: Dictionary, dir: Vector2, at: Vector2, _part: String) -> void:
	l.hurt_t = 0.25; w.emit("drum", {"p": at, "d": dir})
	if l == hall: l.st = "low" if l.st == "tell" else "down"; l.t = 0.0; w.emit("ours", {"p": l.drum.get_center(), "why": "hall"}); return
	_ours(l, "drum"); if l.st in ["high", "down"]: _go(l, "down", w.me)
	elif l.st == "low": l.t = 0.0
## his hand sweeps along the boards, once, from behind: caught, it is the way up to the balcony
func _reach(pl) -> void:
	if hand_.done: return
	var b = w.foe; if b == null or not b.has_method("lend"): return
	if hand_.asked:
		if b.guest and b.st == "think" and b.t > 0.2: hand_.done = true; b.dismiss()
		return
	if pl.p.x > _x(108) and pl.p.x < _x(140) and not pl.dead and pl.lift_t <= 0 and w.may(b, "sweep"): hand_.asked = true; b.lend(Rect2(_x(80), 9, 77, 30)); b.reach("sweep", 0)
func _fall(dt: float, pl) -> void:
	fall.t += dt; fall.s.d = Vector2.ZERO; var b = w.foe; var here: bool = pl.p.x > _x(285.5) and pl.p.x < _x(304) and pl.p.y > fall.s.r.end.y - 0.2
	if fall.st == "up":
		if here and pl.ground: fall.st = "wait"; fall.t = 0.0; w.emit("lift", {"p": fall.s.r.get_center(), "k": "down", "for": DOWN.wait})
	elif fall.st == "wait":
		if fall.t > DOWN.wait: fall.st = "down"; fall.t = 0.0; if b and b.has_method("lend"): b.lend(Rect2(_x(284), fall.s.r.end.y, 20, 30))
	elif fall.st == "down":
		var to: float = maxf(fall.y1, fall.s.r.end.y - DOWN.v * dt); fall.s.d = Vector2(0, to - fall.s.r.end.y); fall.s.r.position.y = to - 0.4
		if b and b.has_method("lend") and b.guest:
			b.sink(fall.s.d.y); if fall.play < PLAY.size() and fall.t > PLAY[fall.play][0] and b.st in ["think", "sleep"] and w.may(b, PLAY[fall.play][1]): b.reach(PLAY[fall.play][1], 2 if PLAY[fall.play][1] == "chomp" else 0); fall.play += 1
			elif fall.play >= PLAY.size() and b.st == "think": b.dismiss()
		if fall.come < (GUEST.size() if w.ease > 0 else 1) and fall.t > GUEST[fall.come]:
			fall.come += 1; var gx: float = pl.p.x + 7.0; if gx > _x(302.5): gx = pl.p.x - 7.0
			w.puppets.put("sword", gx, to, _x(285), _x(303), 14.0)
		for q in w.puppets.list: if q.p.x > _x(284) and q.p.x < _x(304) and q.y > fall.y1 - 0.1: q.y += fall.s.d.y; q.p.y += fall.s.d.y
		if to <= fall.y1: fall.st = "low"; fall.t = 0.0; w.emit("lift_stop", {"p": Vector2(fall.s.r.get_center().x, to)})
	elif b and b.has_method("lend") and b.guest and b.st == "think": b.dismiss()
	_ends()
