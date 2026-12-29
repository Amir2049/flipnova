extends RefCounted
# THE STOLEN SKY (6.0): from star to star, on the back of a whale, a storm behind him. Render-free, fixed steps. Design: docs/2026-12-28-stolen-sky.md
#   a STAR is a ring that lights when he catches it; the stars of one GROUP are a constellation, whole = a heart back. Some sit in a CAGE of the king's: a blow, or flying through it fast
#   a SHEET is a cloth that sinks a moment after he has stood on it; a COMET is an open wrist (sim/tune.gd W_*) that flies its bow and burns out
#   the STORM comes from behind, faster the further he is ahead; it takes a heart and throws him on. A CROW warns, then dives; a blow ends it, and so does THREAD on it
#   the WHALE waits, swims with him on its back, dives (he hangs on the stars), leaps and throws him. Whoever falls is thrown up again by its tail: nobody dies of falling
#   at the end three KNOTS hold the heart of the sky
const T := preload("res://sim/tune.gd")
const N := {"slow": [0.80, 1.0, 1.14], "gap0": 34.0, "back": 11.0, "fast": 10.5,
	"sink": 0.55, "sunk": 2.6, "comet": 22.0, "crow_tell": [0.95, 0.72, 0.58], "crow_v": 15.0, "crow_rest": [1.5, 0.95, 0.6], "crow_stay": 11.0,
	"bolt_tell": [1.25, 1.0, 0.85], "bolt": 0.22, "bolt_w": 1.25, "whale_v": [10.0, 11.0, 12.0], "call": 1.3, "knot": 22.0}
const SEA := -8.0; const BACK := 0.6; const DOCK := 367.0; const LONG := 46.0; const PARTS := 1; const AGAIN := 606.0      # AGAIN: a place to start from on its back, after the dive
## x, y, group; a cage: true
const STARS := [[16, 9.5, 0], [27, 10.2, 0], [38, 9.4, 0], [49, 10.4, 0],
	[84, 11.5, 1], [95, 12.2, 1], [106, 10.8, 1], [124, 9.9, 1, true], [135, 12.0, 1], [146, 11.4, 1], [157, 12.6, 1],
	[190, 14.0, 2], [201, 15.2, 2], [212, 13.8, 2], [239, 12.6, 2, true], [252, 15.6, 2], [263, 14.8, 2],
	[499, 11.6, 3], [510, 12.6, 3], [521, 11.4, 3], [532, 13.0, 3], [543, 11.8, 3], [554, 12.6, 3], [565, 11.4, 3],
	[1009, 70.0, 4], [1017.5, 73.0, 4], [1034.5, 73.0, 4], [1043, 70.0, 4]]
const NAMES := ["THE NEEDLE", "THE BOAT", "THE CROWN", "THE WHALE", "THE HEART"]
const ISLES := [[58, 74, 2.0], [166, 180, 5.0], [272, 284, 7.0], [344, 364, 6.0], [906, 922, 14.0], [1002, 1050, 60.0]]
const SHEETS := [[112, 118, 4.0], [121, 127, 5.4], [218, 224, 5.0], [227, 233, 6.5], [236, 242, 8.0]]
const COMETS := [[Vector2(290, 13.0), Vector2(312, 33.0), Vector2(337, 21.0)], [Vector2(928, 20.5), Vector2(952, 22.0), Vector2(959, 43.0)], [Vector2(967, 46.0), Vector2(991, 46.0), Vector2(997, 67.0)]]
const FLOCKS := [[88, 2], [186, 3], [246, 2], [392, 3], [452, 3], [592, 3], [640, 3], [842, 3]]
const STORMS := [[388, 440], [462, 482], [600, 668]]      # where lightning looks for him on the whale's back
const HOOKS := [[694, "low"], [710, "low"], [726, "high"], [741, "low"], [756, "high"], [769, "low"], [782, "low"], [797, "high"], [811, "low"], [824, "low"]]      # the king's gaffs over the back of the whale: jump, or stay down
const HEART := Vector2(1026, 71.5); const KNOTS := [[1005.6, 60.0, 62.6], [1046.4, 60.0, 62.6], [1026.0, 66.6, 69.4]]
class Star:
	var an; var lit := false; var t := 9.0; var g := 0; var cage := false; var i := 0
	func rect() -> Rect2: return Rect2(an.p - Vector2(1.0, 1.1), Vector2(2.0, 2.2))
class Sheet:
	var s; var y := 0.0; var st := "still"; var t := 0.0
class Comet:
	var an; var a := Vector2.ZERO; var b := Vector2.ZERO; var c := Vector2.ZERO; var u := 0.0; var st := "wait"; var t := 0.0; var long := 1.0
	func at(k: float) -> Vector2: return a.lerp(b, k).lerp(b.lerp(c, k), k)
class Crow:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var st := "come"; var t := 0.0; var age := 0.0; var slot := 0; var an; var d := Vector2.LEFT; var hit := false
	func rect() -> Rect2: return Rect2(p - Vector2(0.75, 0.65), Vector2(1.5, 1.3))
class Bolt:
	var x := 0.0; var on_whale := false; var u := 0.0; var t := 0.0; var st := "tell"; var y := 0.0; var hit := false
class Hook:
	var x := 0.0; var k := ""; var st := "wait"; var t := 9.0; var y := 0.0      # y: where the back of the whale is under it
	func rect() -> Rect2: return Rect2(x - 0.35, y - 2.0, 0.7, 3.3) if k == "low" else Rect2(x - 0.35, y + 2.0, 0.7, 14.0)
class Knot:
	var r: Rect2; var hp := 0.0; var cut := false; var i := 0; var t := 9.0
	func rect() -> Rect2: return r
class Whale:
	var st := "hid"; var x := DOCK; var y := -30.0; var v := 0.0; var vy := 0.0; var t := 0.0; var clock := 0.0; var parts := []; var dived := false; var aboard := false; var tail := 0.0; var tail_at := Vector2.ZERO
	func back(_u := 0.0) -> float: return y + 1.4 + 0.30 * sin(clock * 1.7)      # its back is flat where he runs: a step in it would let him fall through
var w; var stars: Array = []; var isles: Array = []; var sheets: Array = []; var comets: Array = []; var crows: Array = []; var bolts: Array = []; var knots: Array = []; var hooks: Array = []; var clear := 0; var dry := 0; var whale := Whale.new()
var storm := {"on": false, "x": -80.0, "v": 0.0, "end": INF}; var flocks := []; var rng := RandomNumberGenerator.new(); var bolt_t := 1.0; var crow_t := 0.0; var over := false; var end_t := 0.0; var whole := []
var war := false; var duel := false; var gone := 0; var chain := 0; var tosses := 0; var fell := [0.0, 0]; var time := 0.0

func takes(_pl, _i: Dictionary, _dt: float) -> bool: return false      # sim/fleet.gd: he has him for this step
func hard() -> int: return clampi(w.ease, 0, 2)
func sea(x: float) -> float:
	if x < 924.0: return SEA
	if x < 996.0: return lerpf(9.0, 51.0, (x - 924.0) / 72.0)
	return 51.0
func build() -> void:
	w.box(-16, 6, -40, 0); w.arena = false; w.x_end = 1090.0; w.kill_y = -400.0; w.step = 0.6; w.coyote = 0.16
	for q in ISLES: isles.append(w.box(q[0], q[1], q[2] - 0.9, q[2], "thin"))
	for q in SHEETS: var h := Sheet.new(); h.s = w.box(q[0], q[1], q[2] - 0.4, q[2], "thin"); h.y = q[2]; sheets.append(h)
	for q in STARS: var s := Star.new(); s.an = w.anchor(q[0], q[1]); s.an.kind = "star"; s.g = q[2]; s.cage = q.size() > 3; s.i = stars.size(); s.an.on = not s.cage; stars.append(s)
	for q in COMETS:
		var c := Comet.new(); c.a = q[0]; c.b = q[1]; c.c = q[2]; c.an = w.anchor(c.a.x, c.a.y); c.an.kind = "comet"; c.an.wrist = true
		c.long = 0.0; for i in 24: c.long += c.at(i / 24.0).distance_to(c.at((i + 1) / 24.0))
		comets.append(c)
	for i in PARTS: var b = w.box(0, LONG / PARTS + 0.05, -31, -30, "thin"); b.on = false; whale.parts.append(b)
	for q in KNOTS: var k := Knot.new(); k.r = Rect2(q[0] - 0.7, q[1], 1.4, q[2] - q[1]); k.hp = N.knot; k.i = knots.size(); knots.append(k)
	for q in HOOKS: var h := Hook.new(); h.x = q[0]; h.k = q[1]; hooks.append(h)
	w.checks.assign([Vector2(-8, 0)] + ISLES.map(func(q): return Vector2(q[0] + 2.5, q[2]))); w.checks.insert(5, Vector2(AGAIN, BACK + 1.4)); whole.resize(NAMES.size()); whole.fill(false); rng.seed = 5; _lay()

## he starts again from place k. What he has lit stays lit
func again(k: int) -> void:
	var x: float = w.checks[k].x; storm.on = k >= 1; storm.x = x - N.gap0 - 6.0; storm.v = 0.0; storm.end = INF; bolts.clear(); _clear_crows(); bolt_t = 1.2; crow_t = 1.0; w.air = 0.0; chain = 0; fell = [0.0, 0]; dry = 0; clear = 0
	for h in hooks: h.st = "wait"; h.t = 9.0
	flocks = FLOCKS.map(func(q): return [q[0], q[1], q[0] < x]); whale = _new_whale(); if k == 5: whale.st = "ride"; whale.x = x - 22.0; whale.y = BACK; whale.dived = true; whale.v = 7.0; storm.x = whale.x - 12.0
	_lay(); for q in whale.parts: q.d = Vector2.ZERO
	for h in sheets: h.st = "still"; h.t = 0.0; h.s.on = true; h.s.r.position.y = h.y - 0.4; h.s.d = Vector2.ZERO
	for c in comets: _home(c)
	for q in knots: q.cut = false; q.hp = N.knot; q.t = 9.0
	over = false; end_t = 0.0
	if k == 0: for q in stars: q.lit = false; q.an.on = not q.cage
	if k == 0: whole.fill(false)
func _new_whale() -> Whale: var o := Whale.new(); o.parts = whale.parts; return o
func _home(c: Comet) -> void: c.u = 0.0; c.st = "wait"; c.t = 0.0; c.an.p = c.a; c.an.v = Vector2.ZERO; c.an.on = true; c.an.cool = 0.0
func lit() -> int: return stars.filter(func(s): return s.lit).size()

func tick(dt: float, pl) -> void:
	time += dt; end_t += dt if over else 0.0
	_stars(dt, pl); _sheets(dt, pl); _comets(dt, pl); _whale(dt, pl); _crows(dt, pl); _bolts(dt, pl); _hooks(dt, pl); _storm(dt, pl); _knots(dt, pl); _fall(pl)

# ------------------------------------------------------------------ stars and cages
func _stars(dt: float, pl) -> void:
	for s in stars:
		s.t += dt
		if s.cage and s.an.on == false and not pl.dead and pl.speed() > N.fast and s.rect().grow(0.3).has_point(pl.p): _open(s, "through")
		if pl.a == s.an and not s.lit: _light(s, pl)
	if pl.ground: chain = 0
	if pl.ground or pl.a: dry = 0
func _light(s: Star, pl) -> void:
	s.lit = true; s.t = 0.0; w.emit("star", {"p": s.an.p, "i": s.i, "n": lit(), "g": s.g})
	if whole[s.g] or stars.any(func(q): return q.g == s.g and not q.lit): return
	whole[s.g] = true; pl.hearts = mini(pl.most, pl.hearts + 1); w.emit("whole", {"p": s.an.p, "g": s.g, "name": NAMES[s.g]})
func _open(s: Star, why: String) -> void: s.an.on = true; s.cage = false; s.t = 0.0; w.emit("cage", {"p": s.an.p, "i": s.i, "why": why})

# ------------------------------------------------------------------ cloths that sink, comets
func _sheets(dt: float, pl) -> void:
	for h in sheets:
		h.t += dt; h.s.d = Vector2.ZERO
		match h.st:
			"still": if pl.ground and pl.ground_s == h.s: h.st = "shake"; h.t = 0.0; w.emit("sheet", {"p": h.s.r.get_center()})
			"shake": if h.t > N.sink: h.st = "sink"; h.t = 0.0
			"sink": h.s.d.y = -minf(14.0, 20.0 * h.t) * dt; h.s.r.position.y += h.s.d.y; if h.t > 1.1: h.st = "gone"; h.t = 0.0; h.s.on = false; h.s.d = Vector2.ZERO
			"gone": if h.t > N.sunk: h.st = "still"; h.s.on = true; h.s.r.position.y = h.y - 0.4
func _comets(dt: float, pl) -> void:
	for c in comets:
		c.t += dt; c.an.v = Vector2.ZERO
		match c.st:
			"wait": if pl.a == c.an: c.st = "go"; c.t = 0.0; c.an.run += 1; w.emit("comet", {"p": c.an.p, "to": c.c})
			"go":
				var v: float = N.comet * smoothstep(-0.15, 0.35, c.t); var was: Vector2 = c.an.p; c.u = minf(1.0, c.u + v * dt / c.long); c.an.p = c.at(c.u); c.an.v = (c.an.p - was) / dt
				if c.u >= 1.0: if pl.a == c.an: pl.v = c.an.v.limit_length(T.CAP)
				if c.u >= 1.0: c.st = "out"; c.t = 0.0; c.an.on = false; w.emit("comet_end", {"p": c.an.p})
			"out": if c.t > 1.6 and pl.p.x < c.c.x + 6.0: _home(c)

# ------------------------------------------------------------------ the whale
func aboard(pl) -> bool: return pl.ground and pl.ground_s != null and pl.ground_s in whale.parts
func _lay() -> void:
	var o := whale; var l := LONG / PARTS
	for i in PARTS:
		var s = o.parts[i]; var u := (i + 0.5) / PARTS; var to := Vector2(o.x + i * l, o.back(u) - 1.0); s.d = to - s.r.position if s.on and o.st != "hid" else Vector2.ZERO; s.r.position = to; s.on = o.st in ["wait", "ride", "call", "leap"] or o.st in ["dive", "rise"] and o.y > -3.5
func _whale(dt: float, pl) -> void:
	var o := whale; o.t += dt; o.clock += dt; o.tail = maxf(0.0, o.tail - dt); var top: float = N.whale_v[hard()]; var on := aboard(pl)
	match o.st:
		"hid":
			if pl.p.x > 325.0 and pl.p.x < DOCK + 20.0: o.st = "come"; o.t = 0.0; o.x = DOCK; w.emit("whale", {"p": Vector2(DOCK + 23, SEA)})
		"come": o.y = lerpf(-30.0, BACK, _out(o.t / 1.5)) if o.t < 1.5 else BACK; if o.t >= 1.5: _to("wait")
		"wait": if on: _to("ride"); w.emit("ride", {"p": pl.p})
		"ride", "call":
			o.v = move_toward(o.v, top, 7.0 * dt); o.y = move_toward(o.y, BACK, 3.0 * dt)
			if o.st == "ride" and not o.dived and pl.p.x > 484.0: _to("call"); w.emit("call", {"p": Vector2(o.x + LONG, o.y + 2.0), "what": "dive", "for": N.call})
			if o.st == "ride" and o.dived and pl.p.x > 862.0: _to("call"); w.emit("call", {"p": Vector2(o.x + LONG, o.y + 2.0), "what": "leap", "for": N.call})
			if o.st == "call" and o.t > N.call: _to("leap" if o.dived else "dive"); w.emit("leap" if o.dived else "dive", {"p": Vector2(o.x + LONG * 0.5, o.y)})
		"dive": o.vy = maxf(o.vy - 26.0 * dt, -16.0); o.y = maxf(-17.0, o.y + o.vy * dt); if o.t > 1.4: _to("under")
		"under":
			o.x = lerpf(o.x, pl.p.x - 20.0, 1.0 - exp(-2.0 * dt)); if pl.p.x > 557.0 or tosses_here() >= 3 and pl.p.x > 520.0: o.x = pl.p.x + pl.v.x * 0.8 - 21.0; _to("rise"); w.emit("whale", {"p": Vector2(pl.p.x + 4.0, SEA)})
		"rise": o.x += o.v * dt; o.y = lerpf(-17.0, BACK, _out(o.t / 1.0)) if o.t < 1.0 else BACK; if o.t >= 1.0: o.dived = true; o.vy = 0.0; _to("ride")
		"leap":
			o.y = BACK + 16.0 * sin(clampf(o.t / 1.15, 0, 1) * PI / 2); if o.t > 1.05:
				_to("fall"); o.vy = 4.0; if pl.p.x > 830.0 and pl.p.x < 920.0 and not pl.dead: pl.throw_to(Vector2(912.0, ISLES[4][2]), 4.2); w.emit("thrown", {"p": pl.p})
		"fall": o.vy -= 22.0 * dt; o.y += o.vy * dt; if o.y < -40.0: _to("bye")
	if o.st in ["ride", "call", "leap", "dive", "under", "fall"]: o.x += o.v * dt
	_lay()
	var now := aboard(pl)      # on its back his speed is his own; in the air it is his and the whale's
	if now and not o.aboard: pl.v.x -= o.v
	elif o.aboard and not now and pl.flung <= 0.0: pl.v.x += o.v
	o.aboard = now; var over_: bool = pl.p.x > o.x - 4.0 and pl.p.x < o.x + LONG + 4.0 and pl.p.y < o.y + 14.0
	w.air = o.v if o.st in ["ride", "call", "leap"] and (now or over_ and pl.a == null and w.air > 0.0) or o.st in ["ride", "call"] and over_ and pl.a == null and not pl.ground else 0.0
func _to(s: String) -> void: whale.st = s; whale.t = 0.0
static func _out(u: float) -> float: var k := clampf(u, 0, 1) - 1.0; return 1.0 + k * k * (2.2 * k + 1.2)      # a little over it, then back
func tosses_here() -> int: return fell[1]

# ------------------------------------------------------------------ he falls: its tail throws him up again
func _fall(pl) -> void:
	if pl.dead or pl.p.y > sea(pl.p.x) or pl.flung > 0.0 and pl.v.y > 0.0: return
	fell = [pl.p.x, fell[1] + 1] if absf(fell[0] - pl.p.x) < 14.0 else [pl.p.x, 1]; tosses += 1; dry += 1; pl.falls += 1; whale.tail = 0.9; whale.tail_at = pl.p
	pl.a = null; pl._end(); pl.flung = 0.0; pl.dash_t = 0.0; pl.zip_t = 0.0; pl.jumping = false; pl.dash_ok = true; pl.fling = 0.0; pl.stun = 0.0
	var x: float = pl.p.x; pl.p.y = sea(x) + 0.1; var best := 15.0; var top: float = pl.p.y + 10.0; var on_whale: bool = whale.st in ["wait", "ride", "call"] and x > whale.x - 40.0 and x < whale.x + LONG + 40.0
	if on_whale: top = whale.y + 5.4
	elif x > 990.0: best = 1026.0 - x; top = 65.0
	else:
		for q in stars: if (q.an.on or q.cage) and q.an.p.x > x - 1.0 and q.an.p.x - x < best: best = q.an.p.x - x; top = maxf(top, q.an.p.y - 8.0)
		for c in comets: if c.an.on and c.a.x > x - 1.0 and c.a.x - x < best: best = c.a.x - x; top = maxf(top, c.a.y - 7.0)
		for q in ISLES: if q[1] > x and maxf(q[0] - x, -2.0) + 3.0 < best: best = maxf(q[0] - x, -2.0) + 3.0; top = q[2] + 3.6
		if fell[1] >= 3:      # three times in one place: over it
			for q in ISLES: if q[0] > x and q[0] - x < 30.0: best = q[0] - x + 3.0; top = maxf(pl.p.y + 16.0, q[2] + 5.0); break
	var up := sqrt(2.0 * T.GRAV * (top - pl.p.y)); var u := up / T.GRAV + 0.32; pl.flung = u + 0.15; pl.tossed = true; pl.v.y = up
	var vx: float = whale.v + clampf((whale.x + LONG * 0.55 - x) / u, -24.0, 24.0) if on_whale else (best / u) if x > 990.0 else clampf((best - 1.0) / u, 1.0, 22.0)
	pl.v.x = vx; pl.flung_d = signf(vx) if vx != 0.0 else 1.0; pl.safe = maxf(pl.safe, 0.7); pl.ground = false; pl.rise_ok = true; chain = 0; w.emit("toss", {"p": pl.p, "n": fell[1]})
	if dry > [5, 3, 2][hard()]: dry = 0; var v: Vector2 = pl.v; pl.safe = 0.0; if pl.hurt(pl.p + Vector2(0, -1), "sea"): pl.v = v; pl.stun = 0.0      # who never takes hold of anything pays for it

# ------------------------------------------------------------------ the storm behind him
func gap(pl) -> float: return pl.p.x - storm.x
func _storm(dt: float, pl) -> void:
	if not storm.on:
		if pl.ground and pl.p.x > 57.0: storm.on = true; storm.x = pl.p.x - N.gap0; w.emit("storm", {"p": Vector2(storm.x, pl.p.y)})
		return
	if over: storm.x = move_toward(storm.x, -400.0, 90.0 * dt); return
	var g := gap(pl); var goal: float = (18.0 if g > 32.0 else 11.0 if g > 17.0 else 8.6 if g > 9.0 else 6.4) * N.slow[hard()]; if pl.dead: goal = 0.0
	storm.v = move_toward(storm.v, goal, 14.0 * dt); storm.x += storm.v * dt
	if whale.st in ["wait", "come"]: storm.x = minf(storm.x, 345.0)      # it lets him look at the whale for a moment
	elif whale.st in ["ride", "call"]: storm.x = minf(storm.x, whale.x + 1.0)
	storm.x = minf(storm.x, 999.0); storm.end = 1051.0 if pl.p.x > 1002.0 and pl.p.y > 55.0 or storm.end < INF else INF
	if pl.dead or pl.flung > 0.0 and pl.safe > 0.0: return
	if g < 0.6 and pl.hurt(Vector2(pl.p.x - 1.0, pl.p.y), "storm"): storm.x -= N.back; storm.v = 0.0; pl.v = Vector2(17.0, 15.0); pl.stun = 0.0
	elif g < 0.0: pl.p.x = storm.x; pl.v.x = maxf(pl.v.x, 12.0)
	if pl.p.x > storm.end - 0.4: pl.p.x = storm.end - 0.4; pl.v.x = -absf(pl.v.x) * 0.6

# ------------------------------------------------------------------ crows
func _clear_crows() -> void:
	for c in crows: w.anchors.erase(c.an)
	crows.clear()
func call_crows(n: int, pl) -> void:
	for i in n:
		var c := Crow.new(); c.slot = i; c.p = pl.p + Vector2(24.0 + 3.0 * i, 9.0 + 2.0 * i); c.an = w.loose_anchor(c.p); c.an.id = 9000 + gone + crows.size(); c.an.foe = true; c.an.kind = "crow"; w.anchors.append(c.an); crows.append(c)
	w.emit("crows", {"p": pl.p + Vector2(16, 8), "n": n})
func _drop(c: Crow, why: String, d := Vector2.UP) -> void:
	w.anchors.erase(c.an); c.an.on = false; crows.erase(c); if why == "": return
	gone += 1; chain += 1; w.emit("crow_down", {"p": c.p, "d": d, "why": why, "n": chain})
func _crows(dt: float, pl) -> void:
	for q in flocks: if not q[2] and pl.p.x > q[0] and not pl.dead: q[2] = true; call_crows(q[1] + (1 if hard() == 2 else 0) - (1 if hard() == 0 and q[1] > 2 else 0), pl)
	crow_t = maxf(0.0, crow_t - dt); var busy := crows.any(func(c): return c.st in ["tell", "dive"])
	for c in crows.duplicate():
		c.t += dt; c.age += dt; var home: Vector2 = pl.p + Vector2(6.5 + 2.2 * (c.slot % 3), 4.2 + 1.7 * (c.slot % 2) + 0.7 * sin(c.age * 2.6 + c.slot * 2.0)); home.y = minf(home.y, sea(pl.p.x) + 21.0); var was: Vector2 = c.p
		match c.st:
			"come", "wing":
				c.p = c.p.lerp(home, 1.0 - exp(-(2.4 if c.st == "come" else 4.5) * dt)); if c.st == "come" and c.p.distance_to(home) < 2.0: c.st = "wing"; c.t = 0.0
				if c.st == "wing" and c.age > N.crow_stay: c.st = "leave"; c.t = 0.0
				elif c.st == "wing" and c.t > 0.5 and not busy and crow_t <= 0.0 and not pl.dead and pl.safe <= 0.0: busy = true; c.st = "tell"; c.t = 0.0; w.emit("crow_tell", {"p": c.p, "for": N.crow_tell[hard()]})
			"tell": c.p = c.p.lerp(pl.p + Vector2(5.4, 3.4), 1.0 - exp(-9.0 * dt)); if c.t > N.crow_tell[hard()]: c.st = "dive"; c.t = 0.0; c.hit = false; c.d = (pl.p + (pl.v - Vector2(w.air, 0)) * 0.12 - c.p).normalized(); c.v = c.d * N.crow_v + Vector2(pl.v.x + (w.air if pl.ground else 0.0), 0) * 0.8; w.emit("crow_dive", {"p": c.p, "d": c.d})
			"dive":
				c.p += c.v * dt; if not c.hit and c.p.distance_to(pl.p) < 0.95:
					c.hit = true; var c0: float = pl.counter_t; if not pl.hurt(c.p, "crow") and pl.counter_t > c0: _drop(c, "guard", -c.d); continue
				if c.t > 0.75: c.st = "come"; c.t = 0.0; crow_t = N.crow_rest[hard()]
			"leave": c.p += Vector2(4.0, 16.0) * dt; if c.t > 1.6: _drop(c, ""); continue
		if c.st != "dive": c.v = (c.p - was) / dt
		if c.an.cool > T.FOE_REST - 0.3: _drop(c, "thread", Vector2(-1, -0.4)); continue      # THREAD on it: he is past it and it is a rag
		c.an.p = c.p; c.an.v = c.v
		if pl.p.x - c.p.x > 40.0: _drop(c, "")

# ------------------------------------------------------------------ lightning
func _bolts(dt: float, pl) -> void:
	var o := whale; var here: bool = o.st == "ride" and STORMS.any(func(q): return pl.p.x > q[0] and pl.p.x < q[1]) or pl.p.x > 1003.0 and pl.p.y > 59.0 and not over and storm.end < INF and cuts() > 0
	bolt_t -= dt; if here and bolt_t <= 0.0 and not pl.dead:
		bolt_t = N.bolt_tell[hard()] + 0.45; var side := 1.0 if rng.randf() < 0.5 else -1.0
		for q in ([0.0, 7.0 * side] if hard() > 0 else [0.0]): _bolt(pl.p.x + q)
	for b in bolts.duplicate():
		b.t += dt; if b.on_whale: b.x = o.x + b.u; b.y = o.back(b.u / LONG)
		if b.st == "tell" and b.t > N.bolt_tell[hard()]: b.st = "hit"; b.t = 0.0; w.emit("bolt_hit", {"p": Vector2(b.x, b.y)})
		if b.st == "hit" and absf(pl.p.x - b.x) < N.bolt_w and pl.p.y > b.y - 1.0 and not b.hit: b.hit = pl.hurt(Vector2(b.x, pl.p.y), "bolt")
		if b.st == "hit" and b.t > N.bolt or b.on_whale and not o.st in ["ride", "call"]: bolts.erase(b)
func _bolt(x: float) -> void:
	var b := Bolt.new(); b.x = x; b.on_whale = whale.st == "ride"; b.y = 60.0
	if b.on_whale: b.u = clampf(x - whale.x, 3.0, LONG - 2.0)
	bolts.append(b); w.emit("bolt_tell", {"p": Vector2(x, b.y), "for": N.bolt_tell[hard()]})

## the gaffs: they stand still, he comes towards them on the whale
func next_hook(x: float) -> Hook:
	for h in hooks: if h.st == "wait" and h.x > x: return h
	return null
func _hooks(dt: float, pl) -> void:
	var o := whale; if o.st not in ["ride", "call"]: return
	for h in hooks:
		h.t += dt; var u: float = (h.x - o.x) / LONG; h.y = o.back(u) if u > 0.0 and u < 1.0 else o.y
		if h.st == "wait" and h.x - pl.p.x < 17.0 and h.x > pl.p.x: h.st = "tell"; h.t = 0.0; w.emit("hook_tell", {"p": Vector2(h.x, h.y), "k": h.k})
		if h.st == "tell" and h.rect().intersects(pl.body()): if pl.hurt(Vector2(h.x, pl.p.y), "hook"): h.st = "done"; h.t = 0.0; clear = 0; pl.v = Vector2(-4.0 + (0.0 if o.aboard else o.v), 8.0)
		if h.st == "tell" and pl.p.x > h.x + 0.7: h.st = "done"; h.t = 0.0; clear += 1; if over_back(pl): w.emit("hook_clear", {"p": pl.p, "at": Vector2(h.x, h.y), "n": clear, "k": h.k})
func over_back(pl) -> bool: return pl.p.x > whale.x and pl.p.x < whale.x + LONG and pl.p.y > whale.y - 1.0

# ------------------------------------------------------------------ the heart of the sky
func cuts() -> int: return knots.filter(func(k): return k.cut).size()
func _knots(dt: float, pl) -> void:
	for k in knots: k.t += dt
	if over: return
	for k in knots: if not k.cut and not pl.ground and pl.speed() > 13.0 and k.r.grow(0.35).has_point(pl.p): _cut(k, pl)
func _cut(k: Knot, pl) -> void:
	k.cut = true; k.hp = 0.0; k.t = 0.0; w.emit("knot_cut", {"p": k.r.get_center(), "n": cuts()})
	if cuts() < knots.size(): call_crows(1 + int(hard() > 0), pl); return
	over = true; bolts.clear(); for c in crows.duplicate(): _drop(c, "light")
	pl.safe = 99.0; w.emit("free", {"p": HEART, "stars": lit(), "of": stars.size()})

# ------------------------------------------------------------------ what a blow can meet
func targets() -> Array:
	var o := []; if w.me == null: return o
	for c in crows: if c.p.distance_to(w.me.p) < 9.0: o.append({"r": c.rect(), "what": c, "foe": true, "part": "crow", "v": c.v})
	for s in stars: if s.cage and absf(s.an.p.x - w.me.p.x) < 9.0: o.append({"r": s.rect(), "what": s, "foe": true, "part": "cage", "v": Vector2.ZERO})
	if not over and w.me.p.x > 990.0: for k in knots: if not k.cut: o.append({"r": k.r, "what": k, "foe": true, "part": "knot", "v": Vector2.ZERO})
	return o
func struck(what, o: Dictionary, d: Vector2, q: Vector2, part: String) -> void:
	match part:
		"crow": if what in crows: _drop(what, o.id, d)
		"cage": if what.cage: _open(what, o.id)
		"knot":
			if what.cut: return
			what.hp -= o.dmg; what.t = 0.0; w.emit("knot", {"p": q, "d": d, "left": maxf(0.0, what.hp / N.knot)}); if what.hp <= 0.0: _cut(what, w.me)
