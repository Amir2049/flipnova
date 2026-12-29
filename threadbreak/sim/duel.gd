extends "res://sim/sky.gd"
# SEVER (8.0): two who are equal. He lines, you bind. Render-free, fixed steps. Design: docs/2026-12-29-sever.md
#   CUT    a red line, then it is cut: be elsewhere, or DASH through it (it hangs in your thread, he is open)      RUSH  he comes himself, a ring closes: HIT as it closes = CLASH
#   CLASH  3 to 5 beats, HIT on each; hammering loses                      OPEN  after each of his blows: HIT = you are there (as in fleet.gd), again as you come off = gold
#   RAIN   (10.0) the last blow of a chain sends him off: HIT once more = NEEDLE RAIN, eight blows from all sides, a ring closes at its end      TOWER  he throws a tower: a wide line
#   KNOT   blows fill it; full: hold THREAD, all that he has cut becomes one ball, let go
#   GUARD  HIT while he guards: blade on blade; after a few his guard breaks (CALM) or he comes himself (the ring)
#   places 0 the city, 1 it falls, 2 the third side and 3 the giant (sim/deep.gd: from behind him, into the depth), 4 the last cut (hold THREAD to sew, let go when he pulls)
const M := {"far": 26.0, "v": 66.0, "gold_v": 90.0, "rest": 0.09, "gold": [0.10, 0.40], "chain": 2.6, "up": 11.5, "on": 5.0, "near": 3.4,
	"tell": [1.10, 0.88, 0.70], "live": 0.12, "wide": 0.62, "open": [2.1, 1.6, 1.2], "idle": [1.0, 0.62, 0.36], "many": [7, 5, 4], "daze": 1.5,
	"rush": [1.15, 0.94, 0.78], "met": [0.21, 0.17, 0.135], "late": 0.07, "beat": [0.70, 0.60, 0.52, 0.46, 0.40], "slow": [1.18, 1.0, 0.90], "win": [0.17, 0.135, 0.105], "fresh": 0.20,
	"knot_t": 1.05, "ball": 0.42, "guard": [2, 3, 3], "rain": 1.62, "rains": 8, "rain_win": [0.24, 0.19, 0.15], "tower": 2.2, "stitch": 0.46, "need": 10, "pull": [1.0, 0.76, 0.60], "yank": 0.30}
## x0, x1, roofs or pieces [x0, x1, y], rings [x, y], where he begins, his strength, what he does one after the other
const PLACES := [
	{"name": "SEVER", "x0": -4.0, "x1": 92.0, "floor": [[-4, 12, 0], [18, 31, 3.0], [37, 51, 0.5], [57, 69, 4.5], [75, 92, 1.0]], "rings": [[15, 10.5], [24, 13.0], [34, 11.0], [44, 13.2], [54, 12.0], [63, 14.8], [72, 12.0], [83, 12.6]], "start": [2.0, 0.0], "him": [17.0, 6.0], "hp": 70.0, "does": ["one", "rush", "tower", "cross", "rush", "chase", "fan", "tower", "rush", "comb", "floor", "rush", "chase"]},
	{"name": "THE FALL", "x0": 200.0, "x1": 266.0, "floor": [[201, 210, 0], [213.5, 220, 3.6], [223, 233, -0.6], [236.5, 243, 4.6], [246, 255, 0.8], [258, 265, 5.0]], "rings": [[211.5, 11.0], [221, 14.2], [234, 12.0], [244.5, 14.6], [256, 12.6]], "start": [205.0, 0.0], "him": [226.0, 8.0], "hp": 62.0, "does": ["tower", "rush", "cross", "chase", "rush", "fan", "tower", "rush", "comb", "cross", "floor"]},
	{"name": "THE THIRD SIDE", "x0": 990.0, "x1": 1010.0, "floor": [], "rings": [], "start": [1000.0, 60.0], "him": [1000.0, 62.0], "hp": 76.0, "does": ["one", "rush", "bars", "cross", "gate", "chase", "rush", "star", "bars", "wheel", "rush", "cross", "gate"]},
	{"name": "THE GIANT", "x0": 1390.0, "x1": 1410.0, "floor": [], "rings": [], "start": [1400.0, 60.0], "him": [1400.0, 68.5], "hp": 3.0, "does": []},
	{"name": "THE LAST CUT", "x0": 600.0, "x1": 640.0, "floor": [[596, 644, 0]], "rings": [], "start": [608.0, 0.0], "him": [632.0, 5.0], "hp": 1.0, "does": []}]
const POSE := ["drive", "heel", "axe", "cross", "drive", "hammer"]; const DMG := {"strike": 1.0, "gold": 2.0, "clash": 5.0, "knot": 9.0, "rain": 0.35, "end": 3.0, "end_bad": 1.0}; const FILL := {"guard": 3.0, "hoop": 7.0, "strike": 5.0, "gold": 9.0, "threaded": 22.0, "beat": 6.0}
class Sever:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var st := "drift"; var t := 0.0; var k := ""; var hp := 1.0; var HP := 1.0; var left := 0.0; var combo := 0; var face := -1.0; var hit_t := 9.0; var hit_d := Vector2.RIGHT; var from := Vector2.ZERO; var goal := Vector2.ZERO; var n := 0; var until := 0.0; var sent := false
	func open_() -> bool: return st in ["open", "thrown"]
class Cut:
	var p := Vector2.ZERO; var d := Vector2.UP; var t := 0.0; var for_ := 1.0; var st := "tell"; var met := false; var i := 0; var wide := 0.62; var k := "cut"
	func off(q: Vector2) -> float: return absf((q - p).cross(d))
var him := Sever.new(); var lines: Array = []; var plan: Array = []; var at := 0; var quiet := false; var knot := 0.0; var knot_t := -1.0; var ball_t := -1.0; var ball_k := 0.0; var ball_p := Vector2.ZERO; var ball_a := Vector2.ZERO
var f := false; var f_t := 0.0; var f_d := Vector2.RIGHT; var f_gold := false; var since := 9.0; var want := 0.0; var want_gold := false; var early := false; var pose := 0; var press_t := 9.0; var chain_t := 9.0; var best_chain := 0; var golds := 0; var marked := {}; var clashes := 0
var clash_t := -1.0; var clash_i := 0; var clash_n := 3; var clash_miss := 0; var clash_next := 0.0; var clash_last := 0.0; var clash_at := Vector2.ZERO; var clash_to := Vector2.ZERO; var clash_mid := Vector2.ZERO; var clash_side := 1.0
var deep = preload("res://sim/deep.gd").new(); var guards := 0; var guard_t := 9.0; var f_red := false; var act := {}; var pieces: Array = []; var floors: Array = []; var rings_: Array = []; var ids := 0; var hearts_ := 0; var pl_ = null
var rain_t := -1.0; var rain_i := 0; var rain_at := Vector2.ZERO; var rain_to := Vector2.ZERO; var rain_side := 1.0; var rained := false; var sew := false; var sewn := 0.0; var pull := ""; var pull_t := 0.0; var pull_n := 1.6; var whole_ := false; var held := false; var torn_t := 9.0

func build() -> void:
	war = true; duel = true; w.arena = false; w.x_end = 1700.0; w.kill_y = -400.0; w.step = 0.6; w.coyote = 0.16; whole.resize(NAMES.size()); whole.fill(false); w.checks.clear()
	for i in PLACES.size():
		var o: Dictionary = PLACES[i]; var fl := []; for q in o.floor: var b = w.box(q[0], q[1], q[2] - 0.9, q[2], "thin"); fl.append(b); if i == 1: pieces.append(b)
		floors.append(fl); var rs := []; for q in o.rings: rs.append(w.anchor(q[0], q[1]))
		rings_.append(rs); w.checks.append(Vector2(o.start[0], o.start[1]))
	rng.seed = 5; deep.setup(self)
func place() -> Dictionary: return PLACES[at]
func sea(_x: float) -> float: return -11.0
func reached(k: int, _pl) -> bool: return at >= k and act.is_empty()
func again(k: int) -> void:
	var kept := 1.0; if k == at and pl_ != null and pl_.dead and him.HP > 0.0: kept = [him.hp / him.HP, 0.5 + 0.5 * him.hp / him.HP, 1.0][hard()]      # what he has lost he does not get back on CALM, half of it on FAIR
	lines.clear(); plan.clear(); storm.on = false; storm.x = -900.0; over = false; end_t = 0.0; dry = 0; fell = [0.0, 0]; w.air = 0.0; chain = 0; act = {}; if k == 0: best_chain = 0; golds = 0; clashes = 0
	var fell_: bool = k == at and pl_ != null and pl_.dead; knot = 0.0; _enter(k, fell_); if k != 3: him.hp = maxf(1.0, him.HP * kept)
func _enter(k: int, keep := false) -> void:
	at = k; var o: Dictionary = PLACES[k]; him.p = Vector2(o.him[0], o.him[1]); him.v = Vector2.ZERO; him.HP = o.hp; him.hp = o.hp; him.n = 0; _go("drift"); him.until = 0.9; him.goal = him.p; f = false; clash_t = -1.0; rain_t = -1.0; rained = false; knot_t = -1.0; ball_t = -1.0; plan.clear(); lines.clear(); since = 9.0; want = 0.0; marked = {}; guards = 0; him.sent = false; deep.enter(k, keep)
	sew = k == 4; sewn = 0.0; pull = ""; pull_t = 0.0; pull_n = 2.2; whole_ = false; torn_t = 9.0
	for i in rings_.size(): for q in rings_[i]: q.on = i == k
	for q in pieces: q.on = true; q.t = 0.0; q.shake = 0.0
	hearts_ = pl_.hearts if pl_ != null else 0
func _go(st: String) -> void: him.st = st; him.t = 0.0
func open(left: float) -> void: _go("open"); him.left = left; him.combo = 0; plan.clear(); w.emit("open", {"p": him.p, "for": left})

func tick(dt: float, pl) -> void:
	pl_ = pl; time += dt; end_t += dt if over else 0.0; since += dt; chain_t += dt; guard_t += dt; him.hit_t += dt; torn_t += dt; if chain > 0 and chain_t > M.chain and not f and clash_t < 0.0 and rain_t < 0.0 and act.is_empty(): w.emit("chain_end", {"n": chain, "p": pl.p}); chain = 0
	if over: return
	if not act.is_empty(): _act(dt, pl); return
	_him(dt, pl); _cuts(dt, pl); _pieces(dt); if deep.on: deep.tick(dt, pl)
	_ball(dt, pl); _fall(pl)
	hearts_ = pl.hearts; if pl.ground or pl.a: dry = 0
	marked = mark(pl) if not pl.dead and clash_t < 0.0 and rain_t < 0.0 else {}
	if act.is_empty() and not pl.dead and not f and clash_t < 0.0 and rain_t < 0.0 and ball_t < 0.0 and at < 3 and him.hp <= 0.0: _turn(pl)

# ------------------------------------------------------------------ whom he would strike
func mark(pl) -> Dictionary:
	var l: float = pl.p.distance_to(him.p); if l > M.far and not deep.on or him.st in ["rush", "clash", "reel", "giant", "away", "rain"] or him.st == "thrown" and him.sent or sew and not whole_: return {}
	return {"what": him, "part": "sever", "p": him.p, "red": not him.open_(), "r": 1.2}
## s until the ring closes: his rush, or the next beat of a clash
func ring() -> float: return M.rain - rain_t if rain_t >= 0.0 else deep.ring_() if deep.on and deep.st == "leap" else clash_next - clash_t if clash_t >= 0.0 else M.rush[hard()] - him.t if him.st == "rush" else 9.0

# ------------------------------------------------------------------ what the buttons do here. true: player.gd does nothing else in this step
func takes(pl, i: Dictionary, dt: float) -> bool:
	pl_ = pl; press_t += dt; held = i.thread; if over: return false
	if not act.is_empty(): pl.safe = maxf(pl.safe, 0.6); _scene(pl, dt); return true
	if i.hit_p:
		var good := press_t > M.fresh; press_t = 0.0; if clash_t >= 0.0: _answer(pl, good); return true
		if rain_t >= 0.0: if good and absf(ring()) <= M.rain_win[hard()]: _rain_end(pl, true)
		if rain_t >= 0.0: return true
		if chase() and good: _rain_go(pl); return true
		if deep.st == "leap" and deep.on: deep.answer(pl, good); return true
		if him.st == "rush" and ring() < M.met[hard()] and good: _meet(pl); return true
		want = 0.16; if f or since < M.gold[0]: early = true
		want_gold = chain > 0 and not early and since <= M.gold[1]
	else: want = maxf(0.0, want - dt)
	if clash_t >= 0.0: _clash(pl, dt); return true
	if rain_t >= 0.0: _rain(pl, dt); return true
	if deep.on: return deep.takes(pl, i, dt)
	if sew and not over:
		if f: _flash(pl, i, dt)
		else: _sew(pl, i, dt)
		return true
	if knot_t >= 0.0: _wind(pl, i, dt); return true
	if f: _flash(pl, i, dt); return true
	pl.held = 0.0
	if knot >= 100.0 and i.thread_p and pl.stun <= 0.0 and ball_t < 0.0 and him.st not in ["rush", "thrown"]: _knot(pl); return true
	if want > 0.0 and since >= M.rest and pl.stun <= 0.0:
		if mark(pl).is_empty(): return false
		_start(pl); return true
	return false

# ------------------------------------------------------------------ the strike
func _off(pl) -> void:
	pl._end(); pl.a = null; pl.line = null; pl.zip_t = 0.0; pl.dash_t = 0.0; pl.fling = 0.0; pl.flung = 0.0; pl.wind = -1.0; pl.jumping = false; pl.ground = false; pl.coyote = 0.0; pl.jbuf = 0.0; pl.hit_buf = 0.0; pl.wish = false; pl.tbuf = 0.0
func _pose(pl, id: String, d: Vector2, at_ := 0.0) -> void: pl.id = id; pl.hit_t = at_; pl.hit_done = true; pl.struck = {"air": true}; pl.hit_dir = d; pl.serial += 1; pl.power = 0.0
func _start(pl) -> void:
	want = 0.0; f = true; f_red = not him.open_(); f_gold = want_gold and not f_red; f_t = 0.0; f_d = (him.p - pl.p).normalized() if him.p.distance_to(pl.p) > 0.05 else Vector2(pl.face, 0); _off(pl); if absf(f_d.x) > 0.15: pl.face = signf(f_d.x)
	pose += 1; _pose(pl, "break" if whole_ else "counter" if f_gold else POSE[pose % POSE.size()], f_d); w.emit("flash", {"p": pl.p, "to": him.p, "gold": f_gold, "red": f_red, "part": "sever"})
func _flash(pl, i: Dictionary, dt: float) -> void:
	f_t += dt; if not f_red: pl.safe = maxf(pl.safe, 0.16)
	pl.hit_t = minf(pl.hit_t + dt, maxf(0.0, pl._up() - 0.01)); var d: Vector2 = him.p - pl.p; var v: float = M.gold_v if f_gold else M.v; if d.length() > 0.05: f_d = d.normalized()
	if d.length() - 1.0 > v * dt and f_t < 1.2: pl.v = f_d * v; pl.p += pl.v * dt; return
	pl.p = him.p - f_d * minf(1.0, d.length()); _land(pl, i)
## he is there: a blow, or blade on blade
func _land(pl, i: Dictionary) -> void:
	f = false; since = 0.0; early = false; pl.dash_ok = true; pl.rise_ok = true; pl.dash_cd = 0.0; pl.hit_t = pl._up(); var side: float = signf(f_d.x) if absf(f_d.x) > 0.15 else pl.face
	if f_red and not him.open_() and not whole_: _guarded(pl, side); return
	guards = 0; chain += 1; chain_t = 0.0; best_chain = maxi(best_chain, chain); if f_gold: golds += 1
	w.emit("strike", {"p": him.p, "d": f_d, "gold": f_gold, "n": chain, "part": "sever"}); if whole_: _last(pl); return
	him.hit_t = 0.0; him.hit_d = f_d; him.v = Vector2(f_d.x * 13.0, f_d.y * 5.0 + 5.0); him.combo += 1; him.left = maxf(him.left, 0.80 if f_gold else 0.55); _hurt(DMG.gold if f_gold else DMG.strike); fill("gold" if f_gold else "strike")
	pl.v = Vector2(side * M.on, M.up); if i.y < -0.5: pl.v = Vector2(side * 3.0, 3.0)
	if i.x * side < -0.4: pl.v.x = -side * M.on
	pl.safe = maxf(pl.safe, 0.22); pl.high = pl.p.y
	if him.combo >= M.many[hard()] and him.hp > 0.0: _launch(pl, side)
## HIT while he guards: it always does something, it costs no chain; he has an answer to somebody who only hammers
func _guarded(pl, side: float) -> void:
	guards = guards + 1 if guard_t < 2.5 else 1; guard_t = 0.0; him.hit_t = 0.12; him.v = Vector2(side * 9.0, 2.0); fill("guard"); pl.v = Vector2(-side * 8.0, 9.0); pl.dash_ok = true; pl.high = pl.p.y; w.emit("guarded", {"p": (pl.p + him.p) / 2.0 + Vector2(side * 0.5, 0), "n": guards, "d": Vector2(side, 0.2)}); if guards < M.guard[hard()] or quiet: return
	guards = 0; if hard() == 0: lines.clear(); open(M.open[0]); him.left = 1.5; w.emit("broken", {"p": him.p})
	else: plan.clear(); begin("rush")
## the last blow of a chain: off he goes, through whatever stands there
func _launch(pl, side: float) -> void:
	var d := Vector2(side, 0.22).normalized(); him.sent = true; rained = false; him.combo = 0; _go("thrown"); him.v = d * (52.0 if not deep.on else 7.0); if deep.on: deep.hv = 170.0
	pl.v = Vector2(-side * 4.0, 13.0); pl.safe = maxf(pl.safe, 0.5); chain_t = -0.9; w.emit("launch", {"p": him.p, "d": d, "to": him.p + d * 26.0, "n": chain})
## he flies off: HIT once more, and the needle comes from all sides
func chase() -> bool: return him.st == "thrown" and him.sent and not rained and at < 3 and rain_t < 0.0 and act.is_empty()
const FROM := [200.0, -15.0, 130.0, 40.0, 245.0, 305.0, 165.0, 5.0]
func _rain_go(pl) -> void:
	rained = true; him.sent = false; rain_t = 0.0; rain_i = 0; rain_side = pl.face; want = 0.0; plan.clear(); lines.clear(); _off(pl); _go("rain"); him.v = Vector2.ZERO; _pose(pl, "drive", (him.p - pl.p).normalized()); rain_at = him.p; rain_to = deep.O + Vector2(0, 1.4)
	if not deep.on: var o := place(); rain_to = Vector2(clampf(him.p.x, o.x0 + 6.0, o.x1 - 6.0), clampf(maxf(him.p.y, _over(him.p.x) + 3.0), 6.0, 13.0))
	w.emit("rain_go", {"p": pl.p, "to": him.p, "at": rain_to})
func _rain(pl, dt: float) -> void:
	rain_t += dt; pl.safe = maxf(pl.safe, 0.5); chain_t = 0.0; if deep.on: deep.hv = 0.0; deep.hz = lerpf(deep.hz, 0.6, 1.0 - exp(-14.0 * dt))
	him.p = rain_at.lerp(rain_to, smoothstep(0.0, 0.22, rain_t)) + Vector2(0, 0.7 * maxf(0.0, rain_t - 0.2)); var due := 0.14 + 0.145 * rain_i; if rain_i < M.rains:
		if rain_t >= due:
			var d := Vector2.from_angle(deg_to_rad(FROM[rain_i])); d.x *= rain_side; var was: Vector2 = pl.p; pl.p = him.p + d * 1.35; rain_i += 1; chain += 1; best_chain = maxi(best_chain, chain); him.hit_t = 0.0; him.hit_d = -d; pl.face = signf(-d.x) if absf(d.x) > 0.1 else pl.face
			_pose(pl, POSE[rain_i % POSE.size()], -d, 0.03); w.emit("rain", {"p": him.p, "from": was, "to": pl.p, "d": -d, "n": rain_i, "chain": chain}); _hurt(DMG.rain)
		else: pl.hit_t = minf(pl.hit_t + dt, maxf(0.0, pl._up() - 0.01))
	else: var u := clampf((rain_t - due + 0.145) / (M.rain - due + 0.145), 0, 1); pl.p = pl.p.lerp(him.p + Vector2(-rain_side * 1.5, 5.2) * sin(minf(1.0, u * 1.15) * PI * 0.5), 1.0 - exp(-16.0 * dt)); pl.face = rain_side; pl.hit_dir = Vector2(rain_side * 0.3, -1).normalized(); pl.id = "axe"; pl.hit_t = minf(u * pl._up(), pl._up() - 0.01)      # above him, and the ring closes
	pl.v = Vector2.ZERO; pl.ground = false; if deep.on: pl.p = pl.p.clamp(deep.box().position, deep.box().end)
	if rain_t > M.rain + M.rain_win[hard()]: _rain_end(pl, false)
func _rain_end(pl, good: bool) -> void:
	rain_t = -1.0; since = 0.0; press_t = 0.0; early = false; var d := Vector2(rain_side * 0.55, -0.83); pl.p = him.p - d * 1.2; pl.dash_ok = true; pl.rise_ok = true; pl.dash_cd = 0.0; pl.face = rain_side; _pose(pl, "break" if good else "axe", d); pl.hit_t = pl_up(pl) if good else pl._up(); pl.v = Vector2(-rain_side * 3.0, 9.0); pl.high = pl.p.y; pl.safe = maxf(pl.safe, 0.7); chain += 1; chain_t = -0.7
	him.sent = true; _go("thrown"); him.v = Vector2(rain_side * (30.0 if good else 22.0), -9.0 if good else 3.0); if deep.on: him.v = Vector2(rain_side * 6.0, 2.0); deep.hv = 190.0
	him.hit_t = 0.0; him.hit_d = d; w.emit("rain_end", {"p": him.p, "d": d, "good": good, "n": chain, "to": him.p + d * 14.0}); _hurt(DMG.end if good else DMG.end_bad); if good: fill("gold")
func fill(k: String) -> void: var was := knot; knot = minf(100.0, knot + FILL[k]); if was < 100.0 and knot >= 100.0: w.emit("knot_full", {"p": pl_.p})
func _hurt(x: float) -> void:
	if at < 3: him.hp -= x

# ------------------------------------------------------------------ SEVER
func _spot(pl, far := 9.0) -> Vector2:      # a place beside him from which he can be seen, never far out
	if deep.on: return deep.spot()
	var o := place(); var side := signf(him.p.x - pl.p.x) if absf(him.p.x - pl.p.x) > 0.5 else 1.0; var x: float = pl.p.x + side * far; if x > o.x1 - 3.0 or x < o.x0 + 3.0: x = pl.p.x - side * far
	return Vector2(clampf(x, o.x0 + 3.0, o.x1 - 3.0), clampf(pl.p.y + 2.6 + 1.6 * sin(time * 1.3), 3.0, 14.0))
func _away(pl) -> void: var was := him.p; _go("away"); him.goal = _spot(pl, 12.0); him.from = was; plan.clear(); w.emit("away", {"p": was, "to": him.goal})
func _him(dt: float, pl) -> void:
	him.t += dt; if absf(pl.p.x - him.p.x) > 0.4 and him.st not in ["thrown"]: him.face = signf(pl.p.x - him.p.x)
	match him.st:
		"drift":
			if not quiet and at < 4: him.goal = _spot(pl)
			var d := him.goal - him.p; him.v = him.v.lerp((d * 3.2).limit_length(17.0), 1.0 - exp(-6.0 * dt)); him.p += him.v * dt
			if at < 3 and not quiet and not pl.dead and him.t > him.until and knot_t < 0.0 and ball_t < 0.0 and not (f and f_red): var does: Array = place().does; begin(does[him.n % does.size()]); him.n += 1
		"tell":
			him.v = him.v.lerp(Vector2.ZERO, 1.0 - exp(-5.0 * dt)); him.p += him.v * dt
			for q in plan.duplicate(): if him.t >= q[0]: plan.erase(q); q[1].call()
			if him.t > him.until: open(M.open[hard()])
		"open":
			him.left -= dt; him.v = him.v.lerp(Vector2(0, -0.8), 1.0 - exp(-4.0 * dt)); him.p += him.v * dt; if him.left <= 0.0 and not f: _away(pl)
		"thrown":
			him.p += him.v * dt; him.v *= exp(-2.4 * dt); if him.sent and him.t > 0.60: him.sent = false; _away(pl)
			elif not him.sent and him.t > 0.5: open(M.daze)
		"away":
			him.p = him.from.lerp(him.goal, smoothstep(0.0, 1.0, clampf(him.t / 0.26, 0, 1))); if him.t > 0.3: _go("drift"); him.until = M.idle[hard()]; him.v = Vector2.ZERO
		"rush":
			var u := clampf(him.t / M.rush[hard()], 0, 1); var side := signf(him.from.x - pl.p.x) if absf(him.from.x - pl.p.x) > 0.3 else 1.0; him.p = him.from.lerp(pl.p + Vector2(side * 1.15, 0.1), pow(u, 3.0))
			if pl.dash_t > 0.0 and ring() < 0.16: him.p = pl.p - Vector2(side * 1.6, -0.4); pl.safe = maxf(pl.safe, 0.3); w.emit("slip", {"p": pl.p, "why": "rush"}); fill("threaded"); open(M.open[hard()])
			elif ring() < -M.late:
				if pl.safe <= 0.0 and not pl.dead: pl.hurt(him.p, "rush")
				him.v = Vector2(-side * 16.0, 3.0); open(M.open[hard()] * 0.6)
	var o := place(); if deep.on: him.p = him.p.clamp(deep.box().position, deep.box().end + Vector2(0, 4.0))
	elif him.st not in ["rush", "clash"]: him.p = Vector2(clampf(him.p.x, o.x0 + 1.0, o.x1 - 1.0), clampf(him.p.y, 1.4, 17.0))
func begin(k: String) -> void:
	him.k = k; _go("tell"); plan.clear(); him.from = him.p; var e := hard(); var T_: float = M.tell[e] * (1.35 if at in [0, 2] and him.n < 2 and not quiet else 1.0) * (1.2 if deep.on else 1.0); var pl = pl_ if pl_ != null else w.me; var ang := func(lo: float, hi: float) -> Vector2: return Vector2.from_angle(deg_to_rad(rng.randf_range(lo, hi)))
	var here := func() -> Vector2: return pl.p + pl.v * 0.22
	match k:
		"one": plan.append([0.0, func(): cut(here.call(), ang.call(58, 122), T_)]); him.until = T_ + 0.2
		"cross": plan.append([0.0, func(): var q: Vector2 = here.call(); cut(q, ang.call(38, 52), T_ * 1.05); cut(q, ang.call(128, 142), T_ * 1.05 + 0.16)]); him.until = T_ * 1.05 + 0.4
		"fan": plan.append([0.0, func(): var d: Vector2 = (pl.p - him.p).normalized(); for j in [-1, 0, 1]: cut(him.p, d.rotated(deg_to_rad(17.0) * j), T_ + 0.10 * (j + 1))]); him.until = T_ + 0.45
		"comb":
			var side := signf(him.p.x - pl.p.x) if absf(him.p.x - pl.p.x) > 0.5 else 1.0; var x0: float = pl.p.x + side * 11.0; for j in 6: plan.append([0.22 * j, func(): cut(Vector2(x0 - side * 4.6 * j, 4.0), ang.call(86, 94), T_)])
			him.until = T_ + 1.4
		"chase": for j in 4: plan.append([0.40 * j, func(): cut(here.call(), ang.call(40, 140), T_ * 0.82)])
		"floor": for j in 2: plan.append([0.62 * j, func(): cut(Vector2(pl.p.x, maxf(w.floor_under(pl.p.x, pl.p.y + 0.5), -3.0) + 0.75), ang.call(-2, 2), T_)])
		"tower": plan.append([0.0, func(): var d: Vector2 = ang.call(66, 114); var q: Vector2 = here.call(); q.x = clampf(q.x, place().x0 + 3.0, place().x1 - 3.0); var c = cut(q, d, T_ * 1.55); c.wide = M.tower; c.k = "bar"; w.emit("tower", {"p": q, "d": c.d, "for": c.for_, "i": c.i})]); him.until = T_ * 1.55 + 0.35
		"star": plan.append([0.0, func(): var q: Vector2 = here.call(); var a0 := rng.randf() * PI; for j in 3: cut(q, Vector2.from_angle(a0 + j * PI / 3.0), T_ * 1.15)]); him.until = T_ * 1.15 + 0.3
		"bars": for j in 3: plan.append([0.62 * j, func(): deep.bar(here.call(), Vector2.from_angle(deg_to_rad([90.0, 0.0, 45.0, 135.0][rng.randi() % 4])), T_ * 1.25)])
		"gate": plan.append([0.0, func(): var g := rng.randf_range(-3.6, 3.6); var a0: float = [0.0, PI / 2.0][rng.randi() % 2]; var d := Vector2.from_angle(a0); var c: Vector2 = deep.O + d.orthogonal() * g * (1.0 if a0 > 1.0 else 0.5); for z in [-1.0, 1.0]: deep.bar(c + d.orthogonal() * z * (deep.M.bar + 1.9), d, T_ * 1.45)]); him.until = T_ * 1.45 + 0.3
		"wheel": var a1 := rng.randf() * PI; for j in 7: plan.append([0.17 * j, func(): cut(deep.O + Vector2(0, 0.3), Vector2.from_angle(a1 + j * PI / 7.0), T_)])
		"rush": _go("rush"); w.emit("rush", {"p": him.p, "for": M.rush[e]}); return
	if k == "chase": him.until = 1.2 + T_ * 0.82 + 0.2
	if k == "floor": him.until = 0.62 + T_ + 0.2
	if k == "bars": him.until = 1.24 + T_ * 1.25 + 0.2
	if k == "wheel": him.until = 1.02 + T_ + 0.2
	w.emit("begin", {"p": him.p, "k": k})

# ------------------------------------------------------------------ lines
func cut(p: Vector2, d: Vector2, for_: float) -> Cut: var c := Cut.new(); c.p = p; c.d = d.normalized(); c.for_ = for_; ids += 1; c.i = ids; lines.append(c); w.emit("cut_tell", {"p": p, "d": c.d, "for": for_, "i": c.i}); return c
func _cuts(dt: float, pl) -> void:
	for c in lines.duplicate():
		c.t += dt; if c.st == "tell":
			if c.t < c.for_: continue
			c.st = "live"; c.t = 0.0; w.emit("cut", {"p": c.p, "d": c.d, "i": c.i, "near": c.off(pl.p)}); if at == 1: _split(c)
		if not c.met and not pl.dead and c.off(pl.p) < c.wide + (2.8 if deep.on and pl.dash_t > 0.0 else 0.3) and (not f or f_red) and knot_t < 0.0:
			if pl.dash_t > 0.0: _threaded(pl, c)
			elif c.off(pl.p) < c.wide and pl.safe <= 0.0: c.met = pl.hurt(c.p + c.d * (pl.p - c.p).dot(c.d) - Vector2(pl.face * 0.1, 0), "cut"); if c.met and f: f = false; f_red = false      # hurt on the way to him: the strike is over
		if c.t > M.live: lines.erase(c)
func _threaded(pl, c: Cut) -> void:
	c.met = true; pl.safe = maxf(pl.safe, 0.25); pl.dash_ok = true; w.emit("threaded", {"p": pl.p, "d": c.d, "to": him.p, "k": c.k}); fill("threaded")
	if c.k == "bar": w.emit("glass", {"p": pl.p, "d": c.d})
	if deep.k == "run": return
	if him.st in ["tell", "open", "drift"]: him.v = (pl.p - him.p).limit_length(9.0) * 1.6; open(M.open[hard()] + 0.5)
func _split(c: Cut) -> void:
	for q in pieces:
		if not q.on or pieces.filter(func(o): return o.on).size() <= 3: continue
		var r: Rect2 = q.r.grow(-0.25); var a := c.p - c.d * 80.0; var b := c.p + c.d * 80.0; if absf(c.d.x) > 0.95 or not World_.crosses(r, a, b): continue
		q.on = false; q.t = 0.0; q.hp = 45; w.emit("split", {"p": q.r.get_center(), "r": q.r, "d": c.d, "at": c.p, "i": pieces.find(q)})
const World_ := preload("res://sim/world.gd")
func _pieces(dt: float) -> void:
	for q in pieces: if not q.on: q.shake = 0.0; q.hp -= 1; if q.hp <= 0 - int(4.0 / dt) + 45: q.on = true; w.emit("piece", {"p": q.r.get_center(), "i": pieces.find(q)})

# ------------------------------------------------------------------ the clash
func _meet(pl) -> void:
	clashes += 1; w.emit("clash", {"p": (pl.p + him.p) / 2.0}); _off(pl); _go("clash"); plan.clear(); lines.clear(); clash_t = 0.0; clash_i = 0; clash_miss = 0; clash_n = [3, 4, 5, 5, 5][at] if clashes > 1 else 3; clash_mid = (pl.p + him.p) / 2.0; clash_mid.y = maxf(clash_mid.y, _over(clash_mid.x)); clash_at = clash_mid; clash_side = signf(him.p.x - pl.p.x) if absf(him.p.x - pl.p.x) > 0.05 else 1.0; clash_last = 0.0; _beat(); fill("beat"); _pose(pl, "cross", Vector2(clash_side, 0), 0.05)
func _beat() -> void:      # the next one: when, and where in the air
	clash_last = clash_next if clash_i > 0 else 0.0; clash_next = clash_last + M.beat[mini(clash_i, 4)] * M.slow[hard()] + (0.16 if clash_i == 0 else 0.0); clash_at = clash_to if clash_i > 0 else clash_mid; var o := place()
	clash_to = Vector2(clampf(clash_mid.x + rng.randf_range(3.5, 6.5) * (1.0 if clash_i % 2 else -1.0), o.x0 + 5.0, o.x1 - 5.0), clampf(clash_mid.y + 1.0 + rng.randf_range(0.5, 4.5), 7.6, 14.0)); if deep.on: clash_to = deep.O + Vector2(rng.randf_range(2.5, 5.5) * (1.0 if clash_i % 2 else -1.0), rng.randf_range(-2.0, 3.2))
	      # above every roof: in front of walls one sees nothing of it
func _clash(pl, dt: float) -> void:
	clash_t += dt; pl.safe = maxf(pl.safe, 0.2); var u := clampf((clash_t - clash_last) / (clash_next - clash_last), 0, 1); clash_mid = clash_at.lerp(clash_to, smoothstep(0.0, 0.85, u)); clash_mid.y = maxf(clash_mid.y, _over(clash_mid.x)); var gap := 0.75 + 3.4 * pow(sin(u * PI), 0.8); var was: Vector2 = pl.p
	pl.p = clash_mid - Vector2(clash_side * gap, 0.15); him.p = clash_mid + Vector2(clash_side * gap, 0.15); pl.v = ((pl.p - was) / dt).limit_length(30.0); pl.face = clash_side; him.face = -clash_side; pl.hit_dir = Vector2(clash_side, 0); pl.hit_t = lerpf(0.02, pl._up(), u)
	if clash_t > clash_next + M.win[hard()]: _next(pl, false)
## never lower than the roofs near it: behind a wall one sees nothing of it
func _over(x: float) -> float:
	var y := -9.0; for q in place().floor: y = maxf(y, q[2] + 2.0 - 2.0 * maxf(0.0, maxf(q[0] - 4.0 - x, x - q[1] - 4.0)))
	return y
func _answer(pl, good: bool) -> void: _next(pl, good and absf(ring()) <= M.win[hard()])
func _next(pl, met: bool) -> void:
	if not met: clash_miss += 1
	clash_i += 1; w.emit("beat", {"p": clash_mid, "met": met, "n": clash_i, "of": clash_n}); if met: fill("beat"); him.hit_t = 0.0
	_pose(pl, ["cross", "drive", "axe", "heel"][clash_i % 4], Vector2(clash_side, 0), 0.03)
	if clash_miss >= 2: _clash_end(pl, false)
	elif clash_i >= clash_n: _clash_end(pl, true)
	else:
		var early_ := clash_t < clash_next; _beat(); if early_ and clash_t < clash_last: clash_last = clash_t
func _clash_end(pl, won: bool) -> void:
	clash_t = -1.0; since = 0.0; press_t = 0.0; pl._end(); var d := Vector2(clash_side, 0.12); pl.dash_ok = true
	if won:
		_pose(pl, "break", d, pl_up(pl)); pl.v = Vector2(-clash_side * 3.0, 9.0); pl.safe = 0.6; chain += 1; chain_t = -0.6; _go("thrown"); him.v = Vector2(clash_side * 46.0, 5.0) if not deep.on else Vector2(clash_side * 8.0, 3.0); if deep.on: deep.hv = 190.0
		him.hit_t = 0.0; him.hit_d = d; var from := him.p; w.emit("clash_won", {"p": from, "d": d, "to": from + d * 16.0}); _hurt(DMG.clash)
	else:
		pl.safe = 0.0; pl.hurt(him.p, "clash"); w.emit("clash_lost", {"p": pl.p, "d": -d}); chain = 0; if not pl.dead and deep.on: pl.v = Vector2(-clash_side * 22.0, -6.0); pl.safe = 1.4
		elif not pl.dead: var x := clampf(pl.p.x - clash_side * 12.0, place().x0 + 3.0, place().x1 - 3.0); pl.stun = 0.0; pl.throw_to(_ground(x), 2.0); pl.safe = 1.4
		_go("drift"); him.until = M.idle[hard()] + 0.7; him.v = Vector2.ZERO
func pl_up(pl) -> float: pl.id = "break"; return pl._up()

# ------------------------------------------------------------------ THE KNOT: all that he has cut
func _knot(pl) -> void: knot_t = 0.0; _off(pl); plan.clear(); lines.clear(); if him.st == "tell": _go("drift"); him.until = 0.6
func _wind(pl, i: Dictionary, dt: float) -> void:
	if knot_t == 0.0: w.emit("knot", {"p": pl.p})
	knot_t += dt; pl.safe = maxf(pl.safe, 0.5); pl.v = pl.v.lerp(Vector2(0, 0.8), 1.0 - exp(-7.0 * dt)); pl.p += pl.v * dt; var y: float = w.floor_under(pl.p.x, pl.p.y + 0.5) + T.HY + 1.0; pl.p.y = maxf(pl.p.y, minf(y, pl.p.y + 5.0 * dt)); pl.ground = false; pl.face = signf(him.p.x - pl.p.x); ball_p = pl.p + Vector2(0, 3.4)
	pl.wind = 0.1; if knot_t < M.knot_t and (i.thread or knot_t < 0.30): return
	ball_k = clampf(knot_t / M.knot_t, 0.2, 1.0); knot_t = -1.0; ball_t = 0.0; ball_a = ball_p; knot = 0.0; pl.wind = -1.0; var d: Vector2 = (him.p - pl.p).normalized(); _pose(pl, "drive", d, 0.02); pl.v = Vector2(-pl.face * 4.0, 8.0); w.emit("knot_go", {"p": ball_p, "to": him.p, "k": ball_k})
func _ball(dt: float, pl) -> void:
	if ball_t < 0.0: return
	ball_t += dt; ball_p = ball_a.lerp(him.p, pow(clampf(ball_t / M.ball, 0, 1), 1.6)); if ball_t < M.ball: return
	ball_t = -1.0; var d := (him.p - ball_a).normalized(); chain += 1; chain_t = -0.6; him.hit_t = 0.0; him.hit_d = d; w.emit("knot_hit", {"p": him.p, "d": d, "k": ball_k}); _go("thrown"); him.v = Vector2(signf(d.x) * 40.0, 8.0) if not deep.on else Vector2(signf(d.x) * 6.0, 3.0); if deep.on: deep.hv = 190.0
	_hurt(DMG.knot * (0.4 + 0.6 * ball_k)); pl.dash_ok = true

# ------------------------------------------------------------------ from one place to the next: a scene, nobody can be hurt in it
const SCENE := {"fall": 4.4, "third": 5.4, "paper": 6.2, "last": 4.4}; const HALF := {"fall": 0.52, "third": 0.42, "paper": 0.36, "last": 0.55}      # when the place changes, as a share of the scene
func turn_at() -> float: return SCENE[act.k] * HALF[act.k]
func _turn(pl) -> void: var k: String = ["fall", "third", "paper", "last"][at]; act = {"k": k, "t": 0.0, "for": SCENE[k], "a": pl.p, "moved": false}; lines.clear(); plan.clear(); _off(pl); _go("drift"); him.until = 9.0; pl.hearts = mini(pl.most, pl.hearts + 1); w.emit("turn", {"k": k, "p": him.p})
func _act(dt: float, _pl) -> void: act.t += dt; him.t += dt; if deep.on: deep.glide(dt)
func _scene(pl, dt: float) -> void:
	var u: float = act.t / act["for"]; var half: float = HALF[act.k]; if not act.moved and u >= half: act.moved = true; var left: Dictionary = act; _enter(at + 1); act = left; him.until = 9.0; pl.p = deep.O + Vector2(-5.0, -4.0) if act.k == "third" else pl.p; w.emit("moved", {"p": w.checks[at]})
	var was: Vector2 = pl.p; if not act.moved: pl.p = act.a.lerp(act.a + Vector2(0, 2.5), smoothstep(0.0, 0.4, u)); him.p = him.p.lerp(act.a + (Vector2(14.0, 9.0) if not deep.on else Vector2(0, 2.5)), 1.0 - exp(-3.0 * dt))
	elif act.k == "third": pl.p = pl.p.lerp(deep.O, 1.0 - exp(-5.0 * dt)); him.p = him.p.lerp(deep.spot(), 1.0 - exp(-2.0 * dt))
	else: var g: Vector2 = w.checks[at] + Vector2(0, T.HY + 0.02); var q := clampf((u - half) / (1.0 - half) * 1.15, 0, 1); pl.p = g + Vector2(-3.0 * (1.0 - q), 15.0 * (1.0 - q) * (1.0 - q))
	if act.k == "fall" and act.moved: _trade(pl, dt)
	pl.v = ((pl.p - was) / dt).limit_length(24.0) if was.distance_to(pl.p) < 5.0 else Vector2(0, -10); pl.ground = u > 0.96 and deep.k != "fly"; pl.face = 1.0; pl.hit_t = -1.0
	if u >= 1.0: act = {}; pl._end(); pl.v = Vector2.ZERO; pl.ground = deep.k != "fly"; pl.safe = 0.8; pl.dash_cd = 0.0; pl.dash_ok = true; since = 9.0; want = 0.0; _go("drift"); him.until = 0.9; w.emit("place", {"i": at, "name": place().name, "p": pl.p})

## down among the pieces: blow for blow, nobody can be hurt in it
func _trade(pl, dt: float) -> void:
	var v: float = act.t - turn_at(); var i := int(act.get("trades", 0)); var out := smoothstep(1.35, 1.75, v); var side := 1.0 if i % 2 else -1.0
	him.p = him.p.lerp(pl.p + Vector2(side * 2.3, 0.9), 1.0 - exp(-14.0 * dt)) if out <= 0.0 else him.p.lerp(w.checks[1] + Vector2(13.0, 7.0), 1.0 - exp(-7.0 * dt)); him.face = signf(pl.p.x - him.p.x); pl.face = -him.face
	if i < 4 and v > 0.22 + 0.33 * i: act["trades"] = i + 1; var d: Vector2 = (him.p - pl.p).normalized(); him.hit_t = 0.0; him.hit_d = d; w.emit("trade", {"p": (pl.p + him.p) * 0.5, "d": d, "n": i + 1})

# ------------------------------------------------------------------ the last cut
func _sew(pl, i: Dictionary, dt: float) -> void:
	pl.v = Vector2.ZERO; pl.ground = true; pl.face = 1.0; pl.p = w.checks[4] + Vector2(0, T.HY + 0.02); pl.stun = 0.0; pl.safe = maxf(0.0, pl.safe - dt); if whole_:
		him.left = 9.0; if want > 0.0 and him.t > 0.25: f_gold = false; want_gold = false; _start(pl)
		return
	pull_t += dt; match pull:
		"": if not quiet and pull_t > pull_n: pull = "tell"; pull_t = 0.0; w.emit("pull_tell", {"p": him.p, "for": M.pull[hard()]})
		"tell": if pull_t > M.pull[hard()]: pull = "live"; pull_t = 0.0; w.emit("pull", {"p": him.p})
		"live": if pull_t > M.yank: pull = ""; pull_t = 0.0; pull_n = rng.randf_range(1.0, 1.9)
	if i.thread and pull == "live" and torn_t > 0.8: torn_t = 0.0; sewn = maxf(0.0, sewn - 2.0); pl.safe = 0.0; pl.hurt(him.p, "torn"); pl.v = Vector2.ZERO; w.emit("torn", {"p": Vector2(620, 6), "left": sewn})
	if not i.thread or torn_t < 0.5: return
	var was := int(sewn); sewn += dt / M.stitch; if int(sewn) > was: w.emit("stitch", {"p": Vector2(620, 1.0 + sewn), "n": int(sewn), "of": M.need})
	if sewn >= M.need: whole_ = true; pull = ""; _go("open"); him.left = 9.0; w.emit("whole_", {"p": him.p})
func _last(pl) -> void: over = true; f = false; end_t = 0.0; him.hp = 0.0; him.hit_t = 0.0; him.hit_d = f_d; _go("beaten"); pl.safe = 99.0; pl.v = Vector2(4.0, 6.0); w.emit("free", {"p": him.p, "chain": best_chain, "golds": golds})

# ------------------------------------------------------------------ he falls: his own thread throws him up again
func _ground(x: float) -> Vector2:
	var best := Vector2(place().start[0], place().start[1]); var bd := INF; for q in floors[at]: if q.on: var c := Vector2(clampf(x, q.r.position.x + 1.5, q.r.end.x - 1.5), q.r.end.y); if absf(c.x - x) < bd: bd = absf(c.x - x); best = c
	return best
func _fall(pl) -> void:
	if deep.on: return
	var o := place(); if pl.p.x < o.x0 - 4.0: pl.p.x = o.x0 - 4.0; pl.v.x = maxf(pl.v.x, 0.0)
	elif pl.p.x > o.x1 + 4.0: pl.p.x = o.x1 + 4.0; pl.v.x = minf(pl.v.x, 0.0)
	if pl.dead or f or clash_t >= 0.0 or pl.p.y > sea(pl.p.x) or pl.flung > 0.0 and pl.v.y > 0.0: return
	tosses += 1; dry += 1; pl.falls += 1; chain = 0; pl.a = null; pl.stun = 0.0; pl.p.y = sea(pl.p.x) + 0.1; pl.throw_to(_ground(pl.p.x), 5.0); pl.tossed = true; pl.rise_ok = true; w.emit("toss", {"p": pl.p, "n": dry})
	if dry > [6, 4, 2][hard()]: dry = 0; var v: Vector2 = pl.v; pl.safe = 0.0; if pl.hurt(pl.p + Vector2(0, -1), "sea"): pl.v = v; pl.stun = 0.0
func targets() -> Array: return []
