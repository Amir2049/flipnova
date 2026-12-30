extends RefCounted
# THE JOURNEY TO THE BEAST: roofs, a train, a factory, a furnace, silence, the hall. Render-free; `sim/world.gd` asks it to build and to tick.
# Plan and measurements: docs/2026-12-26-journey.md. Every place has ONE idea, first where it costs nothing, then in earnest:
#   roofs: the thread carries him     train: it moves, signals sweep over it, the beast eats it from behind     factory: iron that comes down, wheels that go round     furnace: the fire climbs too
# THE TRAIN STANDS STILL in here and the land goes by: `off()` says how far the station has gone and how far the yard still is. So nothing about him has to be reckoned on moving ground.
const V := 18.0; const RAMP := 2.5; const RIDE := 27.0; const SOON := 4.0; const TOP := -60.0
const CARS := [[-189.0, -171.4, 9.0], [-168.0, -150.4, 13.0], [-147.0, -129.4, 17.0], [-126.0, -114.0, 21.0], [-100.0, -83.2, 24.8], [-80.0, -65.4, 99.0], [-62.0, -50.0, 99.0]]      # from, to, when the beast has it
const WARN := 1.4
## the king's hand falls on the wagon he stands on: the same red mark that he will meet in the hall, where it costs less. Only when the king is there
const SLAMS := [17.4, 24.1]; const SLAM := {"need": 1.45, "lock": 0.56, "half": 2.5, "stay": 1.0}
var slam := {}                   # {x, t, st: tell | down, lock}
const REST := [7, 9, 10, 12, 14, 17, 20]      # places where nothing happens: his hearts come back
const MID := 15.6                # the second place to go on from: the ride at this moment
## signals: when it reaches which place on the train, and whether it sweeps low (jump) or high (stay down)
const ARMS := [[4.6, -180.0, "low"], [6.6, -176.0, "low"], [9.6, -160.0, "low"], [11.2, -157.0, "high"], [13.4, -140.0, "low"], [14.4, -138.0, "low"], [16.6, -121.0, "high"], [20.0, -93.0, "low"], [21.4, -92.0, "high"], [23.6, -74.0, "low"]]
const LOW := [0.0, 0.95]; const HIGH := [1.95, 5.2]; const THIN := 0.5; const PLATE := 1.6
const PRESS := {"tell": 0.55, "down": 0.10, "hold": 0.40, "up": 0.8, "tall": 3.4}
const FIRE := [2.6, 5.4, 0.22]; const FAR := 12.0      # m/s at first, at most, more every second; it never stays further below him than this
var w
var t := -1.0                    # the ride: -1 = has not left
var end := RIDE                  # when it stands in the yard: sooner for who is at the front sooner
var cars := []; var yard: Array = []; var station: Array = []
var nests := []                  # balconies between the wheels: once there he does not lose them again
var presses := []                # {x0, x1, y, every, at, k, st}: k = 0 up .. 1 down
var wheels := []                 # {c, r, sp, a, plates}
var fire := {}                   # {x0, x1, y, from, top, v}
const HOLD := 3.0; const LIFT_T := 0.55; const CARRY := 3      # so far below everything he could still land on, the thread takes him back, in this time; so many falls into the same gap and it carries him over
const HELP := 16.0
var help_t := 0.0; var help_n := 0
var bars := {}; var clear := 0      # which bars he has let go by without a scratch
var arrived := false; var down := false; var rested := -1

func build() -> void:
	w.step = 0.75; w.coyote = 0.16
	# --- the roofs. A jump carries 5.9 m, one thread 24 m: what must be crossed is at most 0.7 of that
	if w.king: _heights()
	else: w.box(-660, -657, -48, -10)
	if w.props: w.props.build()
	else: _roofs()
	# --- the station and the train
	station = [w.box(-240, -192, -66, TOP), w.box(-229, -226, TOP, TOP + 1.3), w.box(-203, -200, TOP, TOP + 1.3)]      # luggage: something to do on the way to the train
	for c in CARS: var s = w.box(c[0], c[1], TOP - 2.6, TOP); s.kind = "car"; cars.append(s)
	w.anchor(-107, TOP + 9.2)
	# --- the yard and the factory
	yard = [w.box(-48, 30, -70, TOP)]
	for q in [[1.0, 5.0, 2.7, 0.0], [11.0, 15.0, 2.7, 0.0], [18.5, 22.5, 2.7, 1.35]]: presses.append({"x0": q[0], "x1": q[1], "y": TOP, "every": q[2], "at": q[3], "k": 0.0, "st": "up"})
	w.box(30, 46, -70, TOP - 2.3); w.box(46, 88, -70, TOP)
	_wheel(38, TOP + 2.6, 4.2, -0.48, 6); _wheel(60, -54.4, 5.6, -0.50, 6); _wheel(70.6, -46.0, 5.6, -0.54, 6); _wheel(81, -37.4, 5.0, -0.58, 6)
	nests = [w.box(61.6, 66.2, -50.0, -49.6, "thin"), w.box(72.6, 77.2, -41.6, -41.2, "thin")]
	for q in [[65.5, -50.2], [75.8, -40.4], [84.6, -28.0]]: w.anchor(q[0], q[1])             # the short way for those who can
	# --- the furnace
	w.box(88, 104, -70, -32); w.box(86, 88, -26.5, 26); w.box(104, 122, -70, 13)
	for q in [[95.0, -22.6], [98.6, -14.4], [93.8, -6.2], [98.6, 2.0], [94.5, 9.8], [102.2, 17.6]]: w.anchor(q[0], q[1])
	for q in [[100.5, 104.0, -22.0], [88.0, 91.5, -17.0], [100.5, 104.0, -10.0], [88.0, 91.5, -2.0], [100.5, 104.0, 5.8]]: w.box(q[0], q[1], q[2] - 0.4, q[2], "thin")
	fire = {"x0": 88.0, "x1": 104.0, "from": -39.0, "y": -39.0, "top": 9.5, "v": FIRE[0], "on": false}
	# --- the gate: iron that only speed breaks, and behind it nothing at all
	var g = w.box(121, 122, 13, 19); g.kind = "gate"; g.hp = 1; w.box(118, 125, 19, 30); var far: float = w.Stage.SHIFT if w.king else 0.0; w.box(122 + far, 169 + far, -8, 4)      # with the king there is his BACKSTAGE between the gate and the silence
	w.checks.assign([Vector2(-650, -36), Vector2(-595, -36), Vector2(-539, -36), Vector2(-505, -37), Vector2(-461, -36), Vector2(-399, -38.6), Vector2(-339, -39.5), Vector2(-292, -44), Vector2(-212, TOP), Vector2(-124, TOP), Vector2(-40, TOP), Vector2(48, TOP), Vector2(89.5, -32), Vector2(106, 13), Vector2(130 + far, 4), Vector2(174.5 + far, 4)])
	w.hints = [[-657.0, -640.0, "move"], [-636.0, -596.0, "jump"], [-568.0, -540.0, "thread"], [-522.0, -505.0, "again"], [-208.0, -190.0, "signal"], [-12.0, 6.0, "press"], [27.0, 40.0, "wheel"], [88.0, 104.0, "zip"], [105.0, 121.0, "break"], [136.0 + far, 156.0 + far, "iron"]]
	for k in wheels: _turn(k, 0.0)
	if w.props:
		for k in w.props.CHECKS: w.checks[k] = w.props.CHECKS[k]
		w.hints = [w.hints[0], [-600.6, -596.0, "jump"], [-558.0, -553.0, "jump"], [-524.0, -508.0, "thread"]] + w.hints.slice(4)      # the machines themselves say what they want (view/guide.gd _thing)
	if w.king: w.checks[0] = Vector2(-762, -46); w.hints = [[-768.0, -757.0, "move"], [-756.0, -751.0, "jump"], [-745.0, -729.0, "pad"], [-697.0, -686.0, "climb"], [-688.5, -683.5, "kick"], [-684.0, -664.0, "sail"]] + w.hints.slice(1)

## the way of 1.0 to 14.0; since 15.0 the king has his plays there (sim/props.gd)
func _roofs() -> void:
	w.box(-657, -600, -48, -36); w.box(-625, -621.5, -36, -34.7); w.box(-597, -575, -48, -36); w.box(-571, -555, -48, -34.6)
	w.box(-555, -541, -48, -38.2); w.anchor(-547.5, -26);      # the first thread hangs over a terrace: who falls climbs out and tries again
	w.box(-541, -522, -48, -36)
	w.anchor(-514.5, -28); w.box(-507, -491, -48, -37)
	for q in [[-484, -27.6], [-472, -26.4]]: w.anchor(q[0], q[1])
	w.box(-464, -446, -48, -36)
	for q in [[-440, -26.6], [-429, -25.6], [-417.5, -26.4], [-406, -28]]: w.anchor(q[0], q[1])
	w.box(-402, -382, -48, -38.6)
	for q in [[-374, -28.4], [-362, -27.4], [-350.5, -28.6]]: w.anchor(q[0], q[1])
	w.box(-341, -326, -48, -39.5); w.anchor(-319, -30); w.anchor(-307.5, -31.5)
	w.box(-298, -240, -66, -44)                                                              # the ledge: nothing to do but look
# ------------------------------------------------------------------ 12.1: THE CLIMB, the first thing of all: up to the roofs without a thread. Each of the three things alone first, then his needles come out of the wall, then the long way down
#   a pincushion where a wall is too high | three over a pit of pins | a wall to climb | between two walls, up, needles in the way | from the top with the scarf to the roof where the way has always begun
const PINS := {"tell": 0.75, "out": 0.08, "stay": 0.45, "back": 0.35}
var needles := []                # {x0, x1, y, every, at, d: which way it comes, k: how far 0..1, st}
var pads := []
func _heights() -> void:
	w.box(-772, -768, -64, -14); w.box(-768, -741, -64, -46); w.box(-752, -748.6, -46, -44.7); _pad(-744.0, -46)
	w.box(-741, -731, -64, -38.4)
	var pit = w.box(-731, -705, -64, -48.4); pit.kind = "pins"; for x in [-726.2, -717.6, -709.0]: _pad(x, -47.4)
	w.box(-705, -694, -64, -40)
	w.box(-694, -684, -64, -31); w.box(-690.4, -688.4, -27.0, -11.5).slick = true; w.box(-684, -676, -64, -10).slick = true
	for q in [[-24.0, 0.0, 1.0], [-17.6, 1.3, -1.0]]: needles.append({"x0": -688.4, "x1": -684.0, "y": q[0], "every": 2.6, "at": q[1], "d": q[2], "k": 0.0, "st": "in"})
func _pad(x: float, y: float) -> void: var s = w.box(x - 1.9, x + 1.9, y - 1.0, y + 0.5); s.pad = 1.0; pads.append(s)
func _stitch(pl) -> void:
	if needles.is_empty() or pl.p.x > -640: return
	for q in needles:
		var u := fmod(w.time + q.at, q.every); var free: float = q.every - PINS.tell - PINS.out - PINS.stay - PINS.back; var was: String = q.st
		if u < free: q.st = "in"; q.k = 0.0
		elif u < free + PINS.tell: q.st = "tell"; q.k = 0.06
		elif u < free + PINS.tell + PINS.out: q.st = "out"; q.k = (u - free - PINS.tell) / PINS.out
		elif u < q.every - PINS.back: q.st = "stay"; q.k = 1.0
		else: q.st = "back"; q.k = (q.every - u) / PINS.back
		if was != q.st and q.st in ["tell", "out"]: w.emit("needle_" + q.st, {"p": Vector2(q.x0 if q.d > 0 else q.x1, q.y), "d": q.d})
		if q.st in ["out", "stay"] and pl.safe <= 0 and not pl.dead and Rect2(q.x0 if q.d > 0 else lerpf(q.x1, q.x0, q.k), q.y - 0.18, (q.x1 - q.x0) * q.k, 0.36).intersects(pl.body()): pl.hurt(Vector2(pl.p.x - q.d, q.y), "needle")

func _wheel(x: float, y: float, r: float, sp: float, n: int) -> void:
	var k := {"c": Vector2(x, y), "r": r, "sp": sp, "a": 0.0, "plates": []}; wheels.append(k)
	for i in n: k.plates.append(w.box(x - PLATE, x + PLATE, y - 0.4, y, "thin"))
func _turn(k: Dictionary, dt: float) -> void:
	k.a += k.sp * dt
	for i in k.plates.size():
		var s = k.plates[i]; var a: float = k.a + i * TAU / k.plates.size(); var at: Vector2 = k.c + Vector2(cos(a), sin(a)) * k.r - Vector2(PLATE, 0.4); s.d = at - s.r.position if dt > 0 else Vector2.ZERO; s.r.position = at
## how deep he may fall at x before he is lost
func low(x: float) -> float: return -50.0 if x < -300 else -56.0 if x < -240 else -76.0 if x > -48 and x < 104 else -67.0 if x < -48 else -11.0
## is he lost? Deeper than anything near that he could still land on
func lost(p: Vector2, from) -> bool:
	if from in nests: return p.x > from.r.position.x - 9 and p.x < 88 and p.y < from.r.end.y - 4.5
	var least := INF
	for s in w.solids: if s.on and s.kind != "thin" and s.r.end.x > p.x - 20 and s.r.position.x < p.x + 24 and s.r.end.y > low(p.x): least = minf(least, s.r.end.y)
	return least < INF and p.y < least - HOLD
## where the thread puts him down: the place he left, or the next one if that has gone or if he has fallen here too often
func put(from, x: float, over: bool) -> Vector2:
	var best = null
	if from != null and from.on and not over and not _going(from): best = from
	else:
		for s in w.solids: if s.on and s.kind in ["solid", "car"] and s.r.size.x > 5 and s.r.end.x > x + 1.5 and absf(s.r.end.y - (from.r.end.y if from != null else TOP)) < 12 and not _going(s) and (best == null or s.r.position.x < best.r.position.x): best = s
	if best == null: return Vector2.INF
	var m: float = minf(1.4, best.r.size.x / 2); return Vector2(clampf(x, best.r.position.x + m, best.r.end.x - m), best.r.end.y)
func _going(s) -> bool: var i := cars.find(s); return i >= 0 and CARS[i][2] - t < 1.6 and not arrived
## how far the train has gone after u seconds
func gone(u: float) -> float:
	var a := clampf(u, 0, RAMP); var b := clampf(u - RAMP, 0, end - 2 * RAMP); var c := clampf(u - end + RAMP, 0, RAMP); return V * (a * a / RAMP / 2 + b + c - c * c / RAMP / 2)
## 0 = stands, 1 = full speed. Not metres: the wind and the wheels are played by it
func fast() -> float: return clampf(minf(t / RAMP, (end - t) / RAMP), 0, 1)
func riding() -> bool: return t >= 0 and t < end
## where the land is that he came from, and the land he goes to, against where they are built
func off() -> Vector2: return Vector2(-gone(maxf(0, t)), gone(end) - gone(maxf(0, t)))
## the signals now: [rect, low or high, s until it is over x]
func arms() -> Array:
	var out := []; if not riding(): return out
	for q in ARMS:
		var x: float = q[1] + gone(q[0]) - gone(t); var h: Array = LOW if q[2] == "low" else HIGH
		if x > -235 and x < -20: out.append([Rect2(x - THIN / 2, TOP + h[0], THIN, h[1] - h[0]), q[2]])
	return out
## the beast behind the train: [is it there, where its nose is, how near it is to the next bite 0..1]
func hunter() -> Array:
	if t < 3.0 or t > end - 0.8: return [false, 0.0, 0.0]
	for i in CARS.size(): if CARS[i][2] > t: var u := clampf(1.0 - (CARS[i][2] - t) / WARN, 0, 1); var from: float = CARS[i][0]; var back := lerpf(14.0, 4.6, smoothstep(3.0, 6.0, t)) if i == 0 else lerpf(9.0, 4.6, smoothstep(CARS[i - 1][2], CARS[i - 1][2] + 1.6, t)); return [true, from - back + 3.4 * u * u, u]
	return [false, 0.0, 0.0]
## he starts again from place k: what hangs on time starts with him
func again(k: int) -> void:
	slam = {}; bars.clear(); clear = 0; rested = k; t = -1.0; end = RIDE; arrived = false; if k == 9: t = MID
	if k >= 10: t = RIDE + 5; arrived = true
	for i in cars.size(): cars[i].on = t < CARS[i][2]; cars[i].shake = 0.0
	for s in yard: s.on = arrived
	down = k >= 10; if down: for s in cars: s.on = false
	for s in station: s.on = t < RAMP
	fire.y = fire.from; fire.v = FIRE[0]; fire.on = false
	for s in w.solids: if s.kind == "gate": s.on = true
func tick(dt: float, pl) -> void:
	for k in wheels: _turn(k, dt)
	if pl.check in REST and pl.check > rested: rested = pl.check; if pl.hearts < pl.most: pl.hearts = pl.most; w.emit("rest", {"p": pl.p})
	_stitch(pl); _presses(pl); _train(dt, pl); _burn(dt, pl); _help(dt, pl)
## whoever cannot get up the wheels is not kept there: after HELP seconds without a step forward the thread takes him one balcony up
func _help(dt: float, pl) -> void:
	if pl.p.x < 30 or pl.p.x > 87.5 or pl.p.y > -31 or pl.dead: help_t = 0.0; help_n = 0; return
	var n: int = nests.find(pl.stood_on) + 1; if n != help_n: help_n = n; help_t = 0.0
	help_t += dt; if help_t < HELP or pl.a != null or pl.lift_t > 0: return
	help_t = 0.0; pl.lift_to(Vector2(89.8, -32) if n >= nests.size() else Vector2(nests[n].r.get_center().x, nests[n].r.end.y), true)
func _presses(pl) -> void:
	for q in presses:
		var u := fmod(w.time + q.at, q.every); var free: float = q.every - PRESS.tell - PRESS.down - PRESS.hold - PRESS.up; var was: String = q.st
		if u < free: q.st = "up"; q.k = 0.0
		elif u < free + PRESS.tell: q.st = "tell"; q.k = 0.04
		elif u < free + PRESS.tell + PRESS.down: q.st = "down"; q.k = (u - free - PRESS.tell) / PRESS.down
		elif u < q.every - PRESS.up: q.st = "hold"; q.k = 1.0
		else: q.st = "lift"; q.k = (q.every - u) / PRESS.up
		if was != q.st and q.st in ["tell", "hold"]: w.emit("press_" + q.st, {"p": Vector2((q.x0 + q.x1) / 2, q.y), "w": q.x1 - q.x0})
		if q.st in ["down", "hold"] and pl.safe <= 0 and Rect2(q.x0, q.y + PRESS.tall * (1 - q.k), q.x1 - q.x0, PRESS.tall).intersects(pl.body()): pl.hurt(Vector2(q.x1 if pl.p.x < q.x1 - 1.0 else q.x0, q.y), "press")
func _train(dt: float, pl) -> void:
	if t < 0:
		if pl.p.x > -186.0 and pl.p.x < -150.0 and pl.ground and pl.p.y < TOP + 3: t = 0.0; w.emit("ride", {"p": pl.p})
		else: return
	if arrived:
		if not down and pl.p.x > -43.0 and pl.ground: down = true; w.emit("bridge", {"p": Vector2(-56, TOP)}); for s in cars: s.on = false
		return
	for i in ARMS.size():      # a bar has gone by and he was not touched: that is worth something
		var bx: float = ARMS[i][1] + gone(ARMS[i][0]) - gone(t); if bars.get(i, false) or t < ARMS[i][0] - 2.0 or bx > pl.p.x: continue
		bars[i] = true; if absf(bx - pl.p.x) < 3.0 and pl.safe <= 0 and not pl.dead and pl.lift_t <= 0: clear += 1; w.emit("clear", {"p": pl.p, "k": ARMS[i][2], "n": clear, "at": Vector2(bx, TOP + (LOW[1] if ARMS[i][2] == "low" else HIGH[0]))})
	var was := t; t += dt; for q in [2.0, RAMP]: if was < q and t >= q: if q == RAMP: for s in station: s.on = false
	for i in cars.size():
		var end: float = CARS[i][2]; if not cars[i].on: continue
		if was < end - WARN and t >= end - WARN: cars[i].shake = WARN; w.emit("car_shakes", {"p": Vector2(CARS[i][0], TOP), "s": cars[i]})
		if t >= end: cars[i].on = false; w.emit("car_gone", {"p": Vector2((CARS[i][0] + CARS[i][1]) / 2, TOP), "s": cars[i], "i": i})
	for q in ARMS: var at: float = q[0] - 1.05; if was < at and t >= at: w.emit("signal", {"k": q[2], "p": Vector2(q[1], TOP)})
	if pl.safe <= 0: for q in arms(): if q[0].intersects(pl.body()): pl.hurt(Vector2(pl.p.x + 1, pl.p.y), "signal_" + q[1]); break
	if w.king: _slam(dt, pl, was)
	if pl.p.x > CARS[6][0] and pl.ground and end > t + SOON: end = t + SOON
	if t >= end: arrived = true; for s in yard: s.on = true
	if arrived: w.emit("arrived", {"p": Vector2(-50, TOP)})
func _slam(dt: float, pl, was: float) -> void:
	for at in SLAMS: if was < at and t >= at and not pl.dead and pl.lift_t <= 0: slam = {"x": pl.p.x, "t": 0.0, "st": "tell", "lock": false}; w.emit("hand", {"p": Vector2(pl.p.x, TOP)})
	if slam.is_empty(): return
	slam.t += dt
	if slam.st == "tell":
		if slam.t < SLAM.need * SLAM.lock:
			slam.x = pl.p.x + pl.v.x * 0.1; for c in CARS: if pl.p.x > c[0] - 1.5 and pl.p.x < c[1] + 1.5: slam.x = clampf(slam.x, c[0] + SLAM.half, c[1] - SLAM.half)
		elif not slam.lock: slam.lock = true; w.emit("lock", {"p": Vector2(slam.x, TOP), "w": SLAM.half})
		if slam.t < SLAM.need: return
		slam.st = "down"; slam.t = 0.0; w.emit("stomp", {"p": Vector2(slam.x, TOP), "why": "slam", "i": 1}); if absf(pl.p.x - slam.x) < SLAM.half + 0.15 and pl.p.y < TOP + 2.4: pl.hurt(Vector2(slam.x, TOP + 1), "slam")
	elif slam.t > SLAM.stay: slam = {}
func _burn(dt: float, pl) -> void:
	if not fire.on:
		if pl.p.x > 92.0 and pl.p.x < 104.0 and pl.p.y > -33 and pl.p.y < 9: fire.on = true; w.emit("fire_up", {"p": Vector2(96, -34)})
		return
	if pl.p.x > 104 and pl.p.y > 13: fire.y = move_toward(fire.y, fire.top - 6, dt * 6); return
	fire.v = minf(fire.v + FIRE[2] * dt, FIRE[1]); var calm := maxf(0.5, 1.0 - 0.17 * pl.sad.get(pl.check, 0)); calm *= [0.8, 1.0, 1.08][w.ease]; fire.y = minf(maxf(fire.y + fire.v * calm * dt, pl.p.y - FAR), fire.top)
	if pl.p.x > 88 and pl.p.x < 104 and pl.p.y - 0.72 < fire.y - 0.3: pl.die("fire")
