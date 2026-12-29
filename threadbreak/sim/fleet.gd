extends "res://sim/sky.gd"
# BURN HIS FLEET (7.0): from enemy to enemy, through the hearts of his ships. Render-free, fixed steps. Design: docs/2026-12-29-burn-his-fleet.md
# THE FLASH STRIKE: HIT with somebody in reach = he is there; one blow, he bounces up, and HIT again as he comes off is GOLD. Whoever is marked RED must not be hit now
#   rag     runs at him; one blow and it flies as a stone into the others       boom    carries powder: hit it and it is a bomb, leave it and it blows up beside him
#   gunner  aims, fires a small ball (HIT sends it back)                          thorn   red spikes, out and in
#   tailor  six blows; strikes the deck: a wave to both sides                     kite    hangs in the air between the ships: a stone to step on
#   GUN     three blows, or its own ball                                          BARREL  one lights the next
# A SHIP: no gun left -> its heart is open -> HIT: right through it, and it breaks in two. The third one burns behind him (storm = the fire). The last has three waves and THE GREAT GUN: only THREAD turns its ball round
const M := {"far": 15.0, "v": 62.0, "gold_v": 86.0, "rest": 0.09, "gold": [0.10, 0.38], "chain": 2.3, "up": 12.5, "on": 7.0, "send": 28.0, "send_t": 0.95, "boom_r": 4.0, "barrel_r": 4.2, "gun_r": 4.0, "kite_r": 2.8, "gold_r": 3.4,
	"tell": [0.78, 0.56, 0.42], "lunge_v": 15.0, "lunge": 0.24, "tire": [1.5, 0.95, 0.65], "many": [1, 2, 3], "aim": [1.15, 0.9, 0.7], "small_v": 17.0, "boom_v": 7.4, "boom_tell": [0.85, 0.62, 0.5], "thorn_in": 1.3, "thorn_out": 1.1,
	"slam_tell": [1.15, 0.92, 0.75], "slam_rest": 1.5, "wave_v": 13.0, "volley": [3.0, 2.1, 1.5], "gun_tell": [1.05, 0.85, 0.7], "ball_v": 16.0, "rain": [1.5, 1.05, 0.75], "rain_tell": [1.15, 0.92, 0.78], "rain_r": 2.3, "great_tell": 1.5, "great_v": 13.0, "spin": 0.75, "thru": 0.95, "fire_far": 17.0}
const LIFE := {"tailor": 6.0}; const TALL := {"rag": 0.95, "still": 0.95, "gunner": 0.95, "boom": 0.95, "thorn": 0.95, "tailor": 1.75}
## x0, x1, y; decks [x0, x1, y]; ledges (thin); guns [x, y over the main deck]; the heart; who stands there [kind, x]; powder [x]
const FLEET := [
	{"name": "THE NEEDLE", "x0": 66.0, "x1": 126.0, "y": 4.0, "decks": [[66, 126, 4]], "thin": [[111, 122, 9.2]], "guns": [[104, 4.0], [117, 9.2]], "core": [96, 10.0], "foes": [["rag", 74], ["rag", 84], ["rag", 92], ["boom", 97], ["rag", 100], ["rag", 109], ["gunner", 115], ["rag", 121]], "barrels": [88.5, 107, 109]},
	{"name": "THE SCISSORS", "x0": 178.0, "x1": 258.0, "y": 6.0, "decks": [[178, 204, 6], [206, 232, 10], [234, 258, 6]], "thin": [[202.5, 207, 8.2], [231, 235.5, 8.2], [212, 222, 15.4]], "guns": [[200, 6.0], [228, 10.0], [254, 6.0]], "core": [219, 19.5], "foes": [["rag", 183], ["rag", 189], ["thorn", 195], ["boom", 198], ["thorn", 211], ["rag", 214], ["gunner", 217], ["boom", 222], ["tailor", 225], ["rag", 239], ["thorn", 243], ["boom", 247], ["thorn", 250], ["rag", 252]], "barrels": [192.5, 202, 216, 237, 245, 247]},
	{"name": "THE BURNING ONE", "x0": 290.0, "x1": 410.0, "y": 8.0, "decks": [[290, 299, 8], [300.6, 310, 8], [312.4, 321, 9.2], [323.2, 332, 9.2], [334.6, 344, 7.8], [346, 355, 7.8], [357.8, 366, 9.4], [368, 377, 9.4], [379.8, 389, 8.2], [391, 400, 8.2], [402, 410, 9.6]], "thin": [], "guns": [], "core": [], "foes": [["rag", 305], ["rag", 317], ["boom", 328], ["rag", 339], ["rag", 342], ["boom", 351], ["rag", 362], ["rag", 373], ["boom", 384], ["rag", 395], ["rag", 398], ["rag", 407]], "barrels": [308, 330, 353, 375, 386]},
	{"name": "THE TOWER", "x0": 436.0, "x1": 472.0, "y": 8.0, "decks": [[436, 472, 8]], "thin": [[437, 453, 16], [454, 471, 24], [437, 454, 32], [453, 471, 40], [438, 470, 49]], "guns": [[468, 24.0], [440, 32.0], [467, 40.0]], "core": [454, 58.0], "out": [454, -34, 490, 40], "foes": [["rag", 446, 8], ["boom", 452, 8], ["rag", 441, 16], ["thorn", 447, 16], ["rag", 451, 16], ["rag", 457, 24], ["boom", 461, 24], ["gunner", 449, 32], ["rag", 444, 32], ["thorn", 452, 32], ["rag", 456, 40], ["boom", 460, 40], ["rag", 463, 40], ["tailor", 446, 49], ["rag", 455, 49], ["thorn", 461, 49], ["rag", 465, 49]], "barrels": [[465, 24], [443, 32], [464, 40], [451, 49]]},
	{"name": "THE CROWN", "x0": 516.0, "x1": 606.0, "y": 26.0, "decks": [[516, 606, 26]], "thin": [[532, 542, 31.4], [560, 570, 31.4]], "guns": [[550, 26.0], [537, 31.4], [565, 31.4]], "core": [561, 38.0], "foes": [], "barrels": [528, 546, 572, 574]}]
const WAVES := [[["rag", 534], ["rag", 538], ["rag", 543], ["boom", 547], ["thorn", 552], ["rag", 556]], [["thorn", 530], ["gunner", 540], ["boom", 544], ["rag", 548], ["thorn", 557], ["rag", 562], ["boom", 567], ["rag", 571]], [["tailor", 536], ["thorn", 542], ["boom", 550], ["rag", 554], ["rag", 558], ["tailor", 570], ["gunner", 565], ["boom", 576]], [["thorn", 533], ["tailor", 545], ["boom", 552], ["gunner", 541], ["thorn", 560], ["rag", 564], ["tailor", 574], ["boom", 579]]]
## x, y, shoots
const KITES := [[18, 7.0], [28, 9.0], [38, 8.0], [49, 10.4], [60, 9.8], [137, 14.0], [147, 15.6, true], [157, 13.4], [169, 15.0, true], [269, 13.0], [280, 14.4, true], [420, 14.0], [429, 13.0, true], [446, 14.4], [462, 20.4], [445, 26.0], [463, 34.6], [447, 41.6], [456, 53.0], [498, 38.0], [508, 34.0, true]]
const RINGS := [[76, 15.0], [90, 16.4], [118, 17.0], [152, 21.0], [188, 17.0], [198, 19.0], [240, 17.4], [250, 16.6], [286, 18.0], [445, 21.0], [463, 29.0], [445, 38.0], [462, 47.0], [454, 55.0], [524, 38.0], [551, 40.0], [578, 39.0], [592, 37.0]]
const LAST := 4
const POSE := ["drive", "heel", "axe", "cross", "drive", "hammer"]
class Foe:
	var kind := "rag"; var p := Vector2.ZERO; var v := Vector2.ZERO; var st := "walk"; var t := 0.0; var hp := 1.0; var face := -1.0; var ship = null; var out := false; var hold := false; var x0 := 0.0; var x1 := 0.0; var y := 0.0; var id := 0; var met := {}; var slot := 0; var why := ""; var red_t := 9.0; var hit_t := 9.0
	func dead_() -> bool: return st in ["fly", "gone"]
class Gun:
	var p := Vector2.ZERO; var hp := 3.0; var on := true; var st := "still"; var t := 9.0; var ship = null; var d := Vector2.LEFT; var hit_t := 9.0
class Barrel:
	var p := Vector2.ZERO; var on := true; var fuse := -1.0; var ship = null
class Kite:
	var p := Vector2.ZERO; var home := Vector2.ZERO; var on := true; var t := 0.0; var arms := false; var st := "hang"; var st_t := 0.0; var back_t := 0.0; var i := 0; var after := -1
class Shell:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var on := true; var back := false; var from = null; var big := false; var t := 0.0; var small := false; var an = null; var spin := -1.0; var a0 := 0.0
class Ship:
	var i := 0; var name := ""; var x0 := 0.0; var x1 := 0.0; var y := 0.0; var solids := []; var decks := []; var guns := []; var core := Vector2.INF; var open := false; var gone := false; var shut := false; var seen := false; var wave := -1; var t := 0.0; var doom := -1.0; var turn := 0; var volley := 1.0
	func deck() -> Rect2: return solids[0].r
class Wave:
	var x := 0.0; var y := 0.0; var d := 1.0; var x0 := 0.0; var x1 := 0.0; var t := 0.0; var hit := false
class Rain:
	var p := Vector2.ZERO; var t := 0.0; var st := "tell"
class Great:
	var p := Vector2(601, 29.4); var on := true; var st := "still"; var t := 0.0; var ball: Shell = null
var ships: Array = []; var foes: Array = []; var guns: Array = []; var barrels: Array = []; var kites: Array = []; var shells: Array = []; var waves: Array = []; var rains: Array = []; var sections: Array = []; var great := Great.new(); var rings_: Array = []
var quiet := false      # tests: nobody of them does anything
var pend: Array = []      # powder that is lit: [s, where, how far, for whom]
var f = null; var f_part := ""; var f_d := Vector2.RIGHT; var f_t := 0.0; var f_gold := false; var f_from := Vector2.ZERO; var f_red := false; var since := 9.0; var want := 0.0; var want_gold := false; var early := false; var pose := 0
var golds := 0; var best_chain := 0; var chain_t := 9.0; var felled := 0; var thru := -1.0; var thru_a := Vector2.ZERO; var thru_s: Ship = null; var ids := 0; var rain_t := 0.0; var deck_end = null; var run_ := false; var marked := {}; var sunk := 0

func build() -> void:
	war = true; w.arena = false; w.x_end = 700.0; w.kill_y = -400.0; w.step = 0.6; w.coyote = 0.16; whole.resize(NAMES.size()); whole.fill(false)
	w.box(-34, 8, -3, 0)      # the back of the whale
	for q in FLEET:
		var o := Ship.new(); o.i = ships.size(); o.name = q.name; o.x0 = q.x0; o.x1 = q.x1; o.y = q.y; for d in q.decks: o.solids.append(w.box(d[0], d[1], d[2] - 1.3, d[2], "thin")); o.decks.append(o.solids[-1])      # thin: whoever is thrown up from below comes through
		for d in q.thin: o.solids.append(w.box(d[0], d[1], d[2] - 0.35, d[2], "thin"))
		for g in q.guns: var k := Gun.new(); k.p = Vector2(g[0], g[1] + 1.15); k.ship = o; o.guns.append(k); guns.append(k)
		if q.core.size(): o.core = Vector2(q.core[0], q.core[1])
		o.shut = q.core.is_empty(); ships.append(o)
	sections = ships[2].solids; for q in RINGS: rings_.append(w.anchor(q[0], q[1]))
	deck_end = w.box(630, 676, 17.0, 20.0); var ball = w.anchor(0, 0); ball.kind = "great"; ball.on = false; great.ball = null; great_an = ball
	w.checks.assign([Vector2(-6, 0), Vector2(70, 4), Vector2(182, 6), Vector2(294, 8), Vector2(440, 8), Vector2(520, 26)]); rng.seed = 5
var great_an = null
func reached(k: int, pl) -> bool: return k < w.checks.size() and pl.p.x > w.checks[k].x and pl.p.y > w.checks[k].y - 2.0 and pl.p.x < w.checks[k].x + 90.0
func sea(x: float) -> float: return -12.0 if x < 476.0 else lerpf(-12.0, 9.0, clampf((x - 476.0) / 26.0, 0, 1))

func again(k: int) -> void:
	for a in [foes, barrels, kites, shells, waves, rains, pend]: a.clear()
	f = null; since = 9.0; want = 0.0; chain = 0; chain_t = 9.0; thru = -1.0; thru_s = null; over = false; end_t = 0.0; dry = 0; fell = [0.0, 0]; w.air = 0.0; rain_t = 1.5; marked = {}; storm.on = false; storm.v = 0.0; storm.end = INF; storm.x = -500.0; run_ = false; quiet = false
	if k == 0: golds = 0; best_chain = 0; felled = 0; sunk = 0
	great.on = true; great.st = "still"; great.t = 0.0; great.ball = null; great_an.on = false
	for o in ships:
		o.gone = o.i < k - 1; o.open = false; o.shut = o.core == Vector2.INF; o.seen = false; o.wave = -1; o.doom = -1.0; o.t = 0.0; o.turn = -1; o.volley = 1.4
		for q in o.solids: q.on = not o.gone; q.shake = 0.0; q.t = 0.0
		for g in o.guns: g.on = not o.gone; g.hp = 3.0; g.st = "still"; g.t = 9.0
		if o.gone: continue
		var data: Dictionary = FLEET[o.i]; for q in data.foes: foe(q[0], q[1], o, q[2] if q.size() > 2 else -99.0)
		for x in data.barrels: if x is Array: barrel(x[0], o, x[1])
		for x in data.barrels: if not x is Array: barrel(x, o)
	for i in KITES.size(): var q := Kite.new(); q.i = i; q.home = Vector2(KITES[i][0], KITES[i][1]); q.p = q.home; q.arms = KITES[i].size() > 2; q.t = i * 0.7; kites.append(q); for o in ships: if o.x1 < q.home.x and o.i != 2: q.after = o.i
	for q in kites: q.on = _free_way(q)
	if k == 3: _light_run(w.checks[3].x)
func _light_run(x: float) -> void: storm.on = true; storm.x = x - 24.0; storm.v = 0.0; run_ = true; w.emit("run", {"p": Vector2(x, 8)})
func piece(o: Ship, x: float, y := -99.0) -> Array:      # the deck under x: [x0, x1, y]
	var best := [o.x0, o.x1, o.y]; for q in (o.decks if y < -90.0 else o.solids): if x >= q.r.position.x and x <= q.r.end.x and (y < -90.0 or absf(q.r.end.y - y) < 0.5): best = [q.r.position.x, q.r.end.x, q.r.end.y]
	return best
func foe(kind: String, x: float, o: Ship, y := -99.0) -> Foe:
	var q := Foe.new(); q.kind = kind if kind != "still" else "rag"; q.ship = o; ids += 1; q.id = ids; var d := piece(o, x, y); q.x0 = d[0] + 0.6; q.x1 = d[1] - 0.6; q.y = d[2]; q.p = Vector2(x, q.y + TALL[kind]); q.hp = LIFE.get(kind, 1.0); q.slot = ids % 4; q.t = fmod(ids * 0.37, 1.0)
	if kind == "still": q.st = "still"
	foes.append(q); return q
func barrel(x: float, o: Ship, y := -99.0) -> Barrel: var q := Barrel.new(); q.p = Vector2(x, piece(o, x, y)[2] + 0.62); q.ship = o; barrels.append(q); return q
func alive(o: Ship) -> int: return foes.filter(func(q): return q.ship == o and not q.dead_()).size()
func guns_left(o: Ship) -> int: return o.guns.filter(func(q): return q.on).size()
func here(x: float) -> Ship:
	for o in ships: if not o.gone and x > o.x0 - 14.0 and x < o.x1 + 8.0: return o
	return null

func tick(dt: float, pl) -> void:
	time += dt; end_t += dt if over else 0.0; since += dt; chain_t += dt; if chain > 0 and chain_t > M.chain and f == null and thru < 0.0: w.emit("chain_end", {"n": chain, "p": pl.p}); chain = 0
	_ships(dt, pl); _foes(dt, pl); _guns(dt, pl); _shells(dt, pl); _kites(dt, pl); _waves(dt, pl); _powder(dt); _fire(dt, pl); _rain(dt, pl); _great(dt, pl); _fall(pl); marked = mark(pl, pl.stick) if not pl.dead and thru < 0.0 and not over else {}

# ------------------------------------------------------------------ whom he would strike now
func _marks() -> Array:
	var o := []
	for q in foes: if not q.dead_() and q.st != "drop": o.append({"what": q, "part": "foe", "p": q.p, "red": q.out, "r": 1.0 if q.kind != "tailor" else 1.5})
	for q in guns: if q.on: o.append({"what": q, "part": "gun", "p": q.p, "red": false, "r": 1.4})
	for q in barrels: if q.on: o.append({"what": q, "part": "barrel", "p": q.p, "red": false, "r": 0.9})
	for q in kites: if q.on: o.append({"what": q, "part": "kite", "p": q.p, "red": false, "r": 1.2})
	for q in shells: if q.on and not q.back: o.append({"what": q, "part": "great" if q.big else "shell", "p": q.p, "red": q.big, "r": 2.2 if q.big else 0.8})
	for q in ships: if q.open and not q.gone and q.doom < 0.0: o.append({"what": q, "part": "core", "p": q.core, "red": false, "r": 1.6})
	return o
func mark(pl, st: Vector2) -> Dictionary:
	var best := {}; var bs := INF; var by := st.length() > 0.4; var dir := st.normalized() if by else Vector2(pl.face, 0.0)
	for q in _marks():
		var d: Vector2 = q.p - pl.p; var l := d.length()
		if q.part == "core":      # an open heart is reached from anywhere on the ship
			if pl.p.x > q.what.x0 - 12.0 and pl.p.x < q.what.x1 + 14.0 and minf(l, 7.0) * 1.2 < bs and (not by or d.normalized().dot(dir) > -0.2 or l > 15.0): bs = minf(l, 7.0) * 1.2; best = q
			continue
		if l > M.far: continue
		var dot := d.normalized().dot(dir) if l > 0.4 else 1.0; if dot < (0.30 if by else -0.10) and l > 1.6: continue
		var s := l * (1.9 - dot); if q.part == "shell": s *= 0.6 if q.what.v.dot(d) < 0.0 else 3.0
		if q.part == "barrel": s += 1.5
		if s >= bs or w.blocked(pl.p, q.p): continue
		bs = s; best = q
	return best

# ------------------------------------------------------------------ the flash strike, and the way through a ship. true: he has him, player.gd does nothing else in this step
func takes(pl, i: Dictionary, dt: float) -> bool:
	if i.hit_p:
		want = 0.16; if f != null or since < M.gold[0]: early = true      # pressed before he is off: this one is no gold any more
		want_gold = chain > 0 and not early and since <= M.gold[1]
	else: want = maxf(0.0, want - dt)
	if thru >= 0.0: _through(pl, dt); return true
	if great.ball and great.ball.spin >= 0.0: _turn(pl, dt); return true
	if f != null: _flash(pl, i, dt); return true
	pl.held = 0.0
	if want > 0.0 and since >= M.rest and pl.stun <= 0.0 and not over:
		var st := Vector2(i.x, i.y); var q := mark(pl, st.limit_length(1.0)); if not q.is_empty(): _start(pl, q); return true
	return false
func _start(pl, q: Dictionary) -> void:
	want = 0.0; f = q.what; f_part = q.part; f_red = q.red; f_gold = want_gold and not q.red; f_t = 0.0; f_from = pl.p; f_d = (q.p - pl.p).normalized() if q.p.distance_to(pl.p) > 0.05 else Vector2(pl.face, 0)
	pl._end(); pl.a = null; pl.line = null; pl.zip_t = 0.0; pl.dash_t = 0.0; pl.fling = 0.0; pl.flung = 0.0; pl.wind = -1.0; pl.jumping = false; pl.ground = false; pl.coyote = 0.0; pl.jbuf = 0.0; pl.hit_buf = 0.0; if absf(f_d.x) > 0.15: pl.face = signf(f_d.x)
	pose += 1; pl.id = "break" if q.part == "core" else "counter" if f_gold else POSE[pose % POSE.size()]; pl.hit_t = 0.0; pl.hit_done = true; pl.struck = {"air": true}; pl.hit_dir = f_d; pl.serial += 1; pl.power = 0.0
	w.emit("flash", {"p": pl.p, "to": q.p, "gold": f_gold, "red": f_red, "part": q.part})
func _where() -> Vector2: return f.core if f is Ship else f.p
func _flash(pl, i: Dictionary, dt: float) -> void:
	f_t += dt; pl.safe = maxf(pl.safe, 0.16); pl.hit_t = minf(pl.hit_t + dt, maxf(0.0, pl._up() - 0.01)); var to := _where(); var d: Vector2 = to - pl.p; var v: float = M.gold_v if f_gold else M.v; if d.length() > 0.05: f_d = d.normalized()
	var stop := 1.0 if not f is Ship else 0.2; var l := d.length() - stop
	if l > v * dt and f_t < 1.2: pl.v = f_d * v; pl.p += f_d * v * dt; return
	pl.p = to - f_d * minf(stop, d.length()); var y: float = w.floor_under(pl.p.x, pl.p.y + 1.2) + T.HY + 0.02; if y > pl.p.y and y < pl.p.y + 1.6: pl.p.y = y
	_arrive(pl, Vector2(i.x, i.y))
func _arrive(pl, st: Vector2) -> void:
	var q = f; f = null; since = 0.0; early = false; pl.dash_ok = true; pl.rise_ok = true; pl.dash_cd = 0.0; pl.hit_t = pl._up(); var d := f_d; var side: float = signf(d.x) if absf(d.x) > 0.15 else pl.face
	if f_red and (not q is Foe or q.out):      # thorns, or a ball too big for one hand
		chain = 0; pl.safe = 0.0; pl._end(); pl.hurt(_at(q), "great" if q is Shell else "thorn"); pl.v = Vector2(-side * 11.0, 10.0); w.emit("no", {"p": pl.p}); return
	chain += 1; chain_t = 0.0; best_chain = maxi(best_chain, chain); if f_gold: golds += 1
	w.emit("strike", {"p": _at(q), "d": d, "gold": f_gold, "n": chain, "part": f_part, "from": f_from})
	if q is Ship: _enter(pl, q); return
	blow(q, 2.0 if f_gold else 1.0, d, "strike"); if f_gold: blast(_at(q), M.gold_r, 1.0, "gold")
	pl.v = Vector2(side * M.on, M.up); if st.y > 0.5: pl.v = Vector2(side * 4.0, 18.0)
	elif st.y < -0.5: pl.v = Vector2(side * 3.0, 3.0)
	if st.x * side < -0.4: pl.v.x = -side * M.on
	pl.safe = maxf(pl.safe, 0.22); pl.high = pl.p.y
func _at(q) -> Vector2: return q.core if q is Ship else q.p

# ------------------------------------------------------------------ what a blow does
func blow(q, dmg: float, d: Vector2, why: String) -> void:
	if q is Foe:
		if q.dead_(): return
		q.hit_t = 0.0
		if q.kind == "tailor": q.hp -= dmg; if q.hp > 0.0: w.emit("foe_hit", {"p": q.p, "d": d, "left": q.hp / LIFE.tailor}); return
		_send(q, d, why)
	elif q is Gun:
		if not q.on: return
		q.hp -= dmg; q.hit_t = 0.0; if q.hp > 0.0: w.emit("gun_hit", {"p": q.p, "d": d, "left": q.hp / 3.0}); return
		q.on = false; w.emit("gun_down", {"p": q.p, "n": guns_left(q.ship), "ship": q.ship.i}); blast(q.p, M.gun_r, 1.0, "gun")
	elif q is Barrel:
		if q.on and q.fuse < 0.0: q.fuse = 0.0 if why == "strike" else 0.09
	elif q is Kite:
		if not q.on: return
		q.on = false; q.back_t = 0.0; w.emit("kite_down", {"p": q.p, "d": d}); blast(q.p, M.kite_r, 1.0, "kite")
	elif q is Shell:
		if q.back or q.big: return
		q.back = true; q.t = 0.0; q.v = (_home_of(q) - q.p).normalized() * 46.0; w.emit("return_shot", {"p": q.p, "d": q.v.normalized()})
func _home_of(q: Shell) -> Vector2: return q.from.p if q.from != null else q.p + Vector2(20, 0)
func _send(q: Foe, d: Vector2, why: String) -> void:
	q.st = "fly"; q.t = 0.0; q.why = why; q.out = false; q.met = {q: true}; q.v = Vector2(d.x * M.send, maxf(d.y * M.send, -6.0) + 6.5); if q.kind == "tailor": q.v *= 0.8
	if absf(d.x) < 0.3 and d.y < 0.0: q.v = Vector2(q.face * -14.0, 15.0)
	felled += 1; w.emit("down", {"p": q.p, "d": d, "kind": q.kind, "n": felled, "why": why})
func blast(at: Vector2, r: float, dmg: float, k: String) -> void:
	w.emit("blast", {"p": at, "r": r, "k": k})
	for q in foes.duplicate(): if not q.dead_() and q.p.distance_to(at) < r + 0.5: blow(q, dmg, _off(at, q.p), "blast")
	for q in guns: if q.on and q.p.distance_to(at) < r + 0.7 and k != "kite": blow(q, dmg, _off(at, q.p), "blast")
	for q in barrels: if q.on and q.p.distance_to(at) < r + 0.5: blow(q, dmg, Vector2.UP, "blast")
	for q in kites: if q.on and q.p.distance_to(at) < r and k != "kite": blow(q, dmg, Vector2.UP, "blast")
	for q in shells: if q.on and not q.big and not q.back and q.p.distance_to(at) < r: q.on = false
static func _off(a: Vector2, b: Vector2) -> Vector2: var d := b - a; return (Vector2(d.x if absf(d.x) > 0.1 else 0.4, maxf(d.y, 0.0) + 0.5)).normalized()
func _powder(dt: float) -> void:
	for q in barrels.duplicate(): if q.on and q.fuse >= 0.0: q.fuse -= dt; if q.fuse <= 0.0: q.on = false; blast(q.p, M.barrel_r, 2.0, "barrel")
	for q in pend.duplicate(): q[0] -= dt; if q[0] <= 0.0: pend.erase(q); blast(q[1], q[2], 9.0, q[3])

# ------------------------------------------------------------------ his crew
func _busy() -> int: return foes.filter(func(q): return q.st in ["tell", "lunge", "aim"]).size()
func _go(q: Foe, s: String) -> void: q.st = s; q.t = 0.0
func _foes(dt: float, pl) -> void:
	var e := hard()
	for q in foes.duplicate():
		q.t += dt; q.hit_t += dt; if q.st == "fly": _flies(q, dt); continue
		if q.st == "drop": q.p.y = lerpf(q.y + TALL[q.kind] + 12.0, q.y + TALL[q.kind], clampf(q.t / 0.5, 0, 1)); if q.t > 0.5: _go(q, "walk"); w.emit("foe_land", {"p": q.p})
		if q.st in ["still", "drop"]: continue
		if q.ship.i == 2 and not _on_deck(q): _send(q, Vector2(0.3, 1).normalized(), "fall"); continue
		var d: Vector2 = pl.p - q.p; var far := absf(d.x); if q.st == "walk" and (quiet or pl.dead or far > 19.0 or d.y > 13.0 or d.y < -6.0): q.hold = q.hold; if q.kind != "thorn" or quiet and not q.hold and far > 19.0: continue
		if q.st in ["walk", "rest"]: q.face = signf(d.x) if far > 0.2 else q.face
		match q.kind:
			"rag":
				match q.st:
					"walk":
						_step(q, pl.p.x - q.face * (1.7 + 0.8 * q.slot), 5.2, dt)
						if far < 3.6 and absf(d.y) < 2.4 and _busy() < M.many[e] and pl.safe <= 0.0: _go(q, "tell"); w.emit("foe_tell", {"p": q.p, "for": M.tell[e], "who": q})
					"tell": if q.t > M.tell[e]: _go(q, "lunge"); q.v = Vector2(q.face * M.lunge_v, 0); q.hold = false; w.emit("lunge", {"p": q.p, "d": q.face})
					"lunge":
						q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if not q.hold and absf(pl.p.x - q.p.x) < 1.1 and absf(pl.p.y - q.p.y) < 1.5: q.hold = pl.hurt(q.p, "blade")
						if q.t > M.lunge: _go(q, "rest"); q.hold = false
					"rest": if q.t > M.tire[e]: _go(q, "walk")
			"gunner":
				match q.st:
					"walk": if far > 4.0 and q.t > 0.8 and _busy() < M.many[e] and not w.blocked(q.p, pl.p): _go(q, "aim"); w.emit("aim", {"p": q.p, "for": M.aim[e]})
					"aim": if q.t > M.aim[e]: _go(q, "rest"); var s := shell(q.p + Vector2(q.face * 0.9, 0.2), (pl.p - q.p).normalized() * M.small_v, q); s.small = true; w.emit("shot", {"p": s.p, "d": s.v.normalized(), "small": true})
					"rest": if q.t > M.tire[e] + 0.6: _go(q, "walk")
			"boom":
				match q.st:
					"walk": _step(q, pl.p.x, M.boom_v if far < 14.0 else 4.0, dt); if far < 2.6 and absf(d.y) < 3.0: _go(q, "lit"); w.emit("boom_tell", {"p": q.p, "for": M.boom_tell[e]})
					"lit":
						_step(q, pl.p.x, 3.0, dt); if q.t > M.boom_tell[e]:
							_go(q, "gone"); foes.erase(q); if pl.p.distance_to(q.p) < 3.4 and not pl.dead: pl.hurt(q.p, "powder")
							blast(q.p, M.boom_r, 2.0, "boom")
			"thorn":
				if not q.hold and q.t > (M.thorn_out if q.out else M.thorn_in): q.out = not q.out; q.t = 0.0; w.emit("thorns", {"p": q.p, "out": q.out})
				if not quiet: _step(q, pl.p.x, 1.8 if not q.out else 0.0, dt)
				if q.out and pl.p.distance_to(q.p) < 1.35 and f == null and not quiet: pl.hurt(q.p, "thorn")
			"tailor":
				match q.st:
					"walk", "rest":
						if q.st == "walk": _step(q, pl.p.x - q.face * 3.4, 3.2, dt)
						if q.st == "rest" and q.t > M.slam_rest: _go(q, "walk")
						if q.st == "walk" and far < 11.0 and q.t > 0.5 and not foes.any(func(k): return k != q and k.kind == "tailor" and k.st == "slam_tell"): _go(q, "slam_tell"); w.emit("slam_tell", {"p": q.p, "for": M.slam_tell[e]})
					"slam_tell":
						if q.t > M.slam_tell[e]:
							_go(q, "rest"); w.emit("slam", {"p": Vector2(q.p.x + q.face * 1.8, q.y), "who": q})
							for k in [-1.0, 1.0]: var o := Wave.new(); o.x = q.p.x + k * 1.6; o.y = q.y; o.d = k; o.x0 = q.x0; o.x1 = q.x1; waves.append(o)
func _on_deck(q: Foe) -> bool: return sections.any(func(s): return s.on and q.p.x > s.r.position.x - 0.2 and q.p.x < s.r.end.x + 0.2)
func _step(q: Foe, to: float, v: float, dt: float) -> void: var x := move_toward(q.p.x, clampf(to, q.x0, q.x1), v * dt); q.v.x = (x - q.p.x) / dt; q.p.x = x
func _flies(q: Foe, dt: float) -> void:
	q.v.y -= 24.0 * dt; q.p += q.v * dt; var y: float = w.floor_under(q.p.x, q.p.y + 0.6) + 0.5; if q.p.y < y and q.v.y < 0.0: q.p.y = y; q.v.y *= -0.35; q.v.x *= 0.75
	var met := false; if q.t > 0.02:
		for o in foes.duplicate(): if not o.dead_() and o.st != "drop" and not q.met.has(o) and o.p.distance_to(q.p) < (1.6 if o.kind != "tailor" else 2.1): q.met[o] = true; met = true; if not o.out or true: blow(o, 1.0, (q.v.normalized() + Vector2(0, 0.3)).normalized(), "body"); w.emit("bowl", {"p": o.p})
		for o in guns: if o.on and not q.met.has(o) and o.p.distance_to(q.p) < 1.9: q.met[o] = true; met = true; blow(o, 1.0, q.v.normalized(), "body"); q.v.x *= -0.3
		for o in barrels: if o.on and o.p.distance_to(q.p) < 1.5: met = true; blow(o, 1.0, Vector2.UP, "body")
	if q.kind == "boom" and (met or q.t > 0.42): _go(q, "gone"); foes.erase(q); blast(q.p, M.boom_r, 2.0, "boom"); return
	if q.t > M.send_t or q.p.y < sea(q.p.x) - 6.0: _go(q, "gone"); foes.erase(q); w.emit("poof", {"p": q.p})

# ------------------------------------------------------------------ guns, their balls, the kites
func shell(at: Vector2, v: Vector2, from) -> Shell: var q := Shell.new(); q.p = at; q.v = v; q.from = from; shells.append(q); return q
func _guns(dt: float, pl) -> void:
	for g in guns: g.t += dt; g.hit_t += dt
	var o := here(pl.p.x); if o == null or o.guns.is_empty(): return
	for g in o.guns:
		if g.st == "tell" and not g.on: g.st = "still"
		if g.st == "tell" and g.t > M.gun_tell[hard()]:
			g.st = "still"; g.t = 0.0; var at: Vector2 = g.p + g.d * 1.7; at.y -= 0.15; shell(at, g.d * M.ball_v, g); w.emit("shot", {"p": at, "d": g.d, "small": false})
	if quiet or pl.dead or thru >= 0.0: return
	o.volley -= dt; if o.volley > 0.0: return
	for k in o.guns.size():
		o.turn = (o.turn + 1) % o.guns.size(); var g = o.guns[o.turn]; var d: Vector2 = pl.p - g.p; if not g.on or absf(d.x) < 5.0 or absf(d.x) > 32.0: continue
		g.d = Vector2(signf(d.x), 0) if absf(d.y) < 2.4 else d.normalized(); g.st = "tell"; g.t = 0.0; o.volley = M.volley[hard()]; w.emit("gun_tell", {"p": g.p, "for": M.gun_tell[hard()]}); return
	o.volley = 0.4
func _shells(dt: float, pl) -> void:
	for q in shells.duplicate():
		if q.big: continue
		q.t += dt; q.p += q.v * dt
		if q.back:
			var g = q.from; if g != null and (g is Gun and g.on or g is Foe and not g.dead_() or g is Kite and g.on):
				q.v = (g.p - q.p).normalized() * 46.0; if q.p.distance_to(g.p) < 1.3: q.on = false; blow(g, 3.0, q.v.normalized(), "return"); blast(q.p, 2.6, 1.0, "shell")
			else: for o in foes: if q.on and not o.dead_() and o.p.distance_to(q.p) < 1.4: q.on = false; blast(q.p, 2.6, 1.0, "shell")
		elif not pl.dead and pl.p.distance_to(q.p) < (0.95 if not q.small else 0.75) and f != q:
			if pl.hurt(q.p, "ball"): q.on = false; w.emit("shell_hit", {"p": q.p})
			elif pl.counter_t > 0.0: q.back = true; q.t = 0.0      # met with a parry: back it goes
		elif w.solid_at(q.p): q.on = false; w.emit("shell_hit", {"p": q.p})
		if q.t > 2.8 or not q.on: q.on = false; shells.erase(q)
func _free_way(q: Kite) -> bool: return q.after < 0 or ships[q.after].gone      # the kites behind a ship rise when it is down
func _kites(dt: float, pl) -> void:
	for q in kites:
		if not _free_way(q): q.on = false; q.back_t = 9.0; continue
		q.t += dt; q.st_t += dt; q.p = q.home + Vector2(0.5 * sin(q.t * 0.9), 0.55 * sin(q.t * 1.7)); if not q.on: q.back_t += dt; if q.back_t >= 9.0 and q.after >= 0 and pl.p.x < q.home.x or q.back_t > 6.0 and (q.home.x > pl.p.x + 4.0 or q.home.x > 436.0 and q.home.y > pl.p.y + 4.0) or q.back_t > 1.2 and pl.flung > 0.0 and pl.tossed: q.on = true; q.st = "hang"
		if not q.on or not q.arms or quiet or pl.dead: continue
		if q.st == "hang" and q.st_t > 2.2 and q.p.distance_to(pl.p) < 19.0 and q.p.x > pl.p.x + 3.0 and not kites.any(func(k): return k.st == "tell") and not w.blocked(q.p, pl.p): q.st = "tell"; q.st_t = 0.0; w.emit("aim", {"p": q.p, "for": M.aim[hard()]})
		if q.st == "tell" and q.st_t > M.aim[hard()]: q.st = "hang"; q.st_t = 0.0; var s := shell(q.p + Vector2(-0.8, -0.4), (pl.p + pl.v * 0.25 - q.p).normalized() * M.small_v, q); s.small = true; w.emit("shot", {"p": s.p, "d": s.v.normalized(), "small": true})
func _waves(dt: float, pl) -> void:
	for q in waves.duplicate():
		q.t += dt; q.x += q.d * M.wave_v * dt; if q.x < q.x0 or q.x > q.x1: waves.erase(q); continue
		if not q.hit and absf(pl.p.x - q.x) < 0.7 and pl.p.y - T.HY < q.y + 0.95 and pl.p.y - T.HY > q.y - 0.5: q.hit = pl.hurt(Vector2(q.x, pl.p.y), "wave")

# ------------------------------------------------------------------ the ships
func _ships(dt: float, pl) -> void:
	for o in ships:
		o.t += dt; if o.gone: continue
		if not o.seen and pl.p.x > o.x0 - 4.0 and pl.p.x < o.x1: o.seen = true; w.emit("ship", {"name": o.name, "i": o.i, "p": pl.p}); if o.i == 2: if not storm.on: _light_run(pl.p.x)
		if o.i == LAST and not quiet and o.seen and o.wave < WAVES.size() and (o.wave < 0 or alive(o) <= (1 if o.wave < WAVES.size() - 1 else 2)):
			o.wave += 1; if o.wave < WAVES.size():
				for q in WAVES[o.wave]: var k := foe(q[0], q[1], o); k.st = "drop"; k.t = -0.06 * (k.slot + 1)
				w.emit("wave", {"n": o.wave + 1, "of": WAVES.size(), "p": Vector2(550, o.y)})
		if o.shut or o.open or o.doom >= 0.0 or guns_left(o) > 0: continue
		if o.i == LAST and great.on: continue
		o.open = true; w.emit("core", {"p": o.core, "name": o.name, "i": o.i})
func _enter(pl, o: Ship) -> void:
	thru = 0.0; thru_s = o; thru_a = pl.p; o.doom = 0.0; o.open = false; storm.on = false; w.emit("thru", {"p": o.core, "i": o.i, "name": o.name, "last": o.i == LAST}); pl.v = Vector2(12, -40)
	for q in foes.duplicate(): if q.ship == o and not q.dead_(): _send(q, Vector2(signf(q.p.x - o.core.x), 0.8).normalized(), "ship")
	for q in o.guns: q.on = false
	for q in barrels: if q.ship == o: q.on = false
	shells.clear(); waves.clear()
	var k := 9 if o.i < LAST else 14; for i in k: pend.append([0.12 + 0.10 * i, Vector2(lerpf(o.core.x, o.x0 + 4 if i % 2 else o.x1 - 4, (i + 1.0) / k), o.y + rng.randf_range(-3.0, 3.0)), 5.0, "ship"])
func _through(pl, dt: float) -> void:
	thru += dt; var o := thru_s; var u := clampf(thru / M.thru, 0, 1); var way: Array = FLEET[o.i].get("out", [o.core.x + (o.x1 - o.core.x) * 0.45, o.y - 26.0, o.x1 + 9.0, o.y + 10.0]); var m := Vector2(way[0], way[1]); var e := Vector2(way[2], way[3]); var was: Vector2 = pl.p
	pl.p = thru_a.lerp(m, u).lerp(m.lerp(e, u), u); pl.v = (pl.p - was) / dt; pl.safe = maxf(pl.safe, 0.5); pl.id = "break"; pl.hit_t = pl._up() + 0.02; pl.hit_dir = pl.v.normalized(); pl.face = 1.0; pl.ground = false; o.doom = thru
	if thru < M.thru: return
	thru = -1.0; o.gone = true; sunk += 1; for q in o.solids: q.on = false
	pl._end(); pl.v = Vector2(15.0, 14.5); pl.dash_ok = true; pl.safe = maxf(pl.safe, 1.0); pl.hearts = mini(pl.most, pl.hearts + 1); since = 0.0; chain_t = -0.8; w.emit("sunk", {"p": Vector2((o.x0 + o.x1) / 2, o.y), "i": o.i, "name": o.name, "n": sunk})
	if o.i < LAST: return
	over = true; pl.safe = 99.0; pl.throw_to(Vector2(650.0, 20.0), 6.0); w.emit("free", {"p": o.core, "felled": felled, "chain": best_chain})

# ------------------------------------------------------------------ the one that burns behind him
func _fire(dt: float, pl) -> void:
	if not storm.on: return
	var g := gap(pl); var goal: float = (17.0 if g > 34.0 else 10.4 if g > 15.0 else 8.6 if g > 8.0 else 6.6) * N.slow[hard()]; if pl.dead: goal = 0.0
	storm.v = move_toward(storm.v, goal, 16.0 * dt); storm.x = maxf(storm.x + storm.v * dt, pl.p.x - M.fire_far) if not pl.dead else storm.x      # however fast he is: it stays in the picture
	for q in sections:
		if q.on and q.t <= 0.0 and storm.x > q.r.position.x - 1.5: q.t = 0.45; q.shake = 0.45; w.emit("crack", {"p": Vector2(q.r.get_center().x, q.r.end.y)})
		if q.on and q.t > 0.0: q.t -= dt; if q.t <= 0.0: q.on = false; q.t = 0.0; w.emit("break", {"p": Vector2(q.r.get_center().x, q.r.end.y), "i": sections.find(q)}); blast(Vector2(q.r.get_center().x, q.r.end.y), 5.0, 9.0, "ship")
	if pl.p.x > ships[2].x1 + 3.0 and pl.p.y > 4.0:
		storm.on = false; for q in sections: q.on = false
		ships[2].gone = true; sunk += 1; pl.hearts = mini(pl.most, pl.hearts + 1); for q in foes.duplicate(): if q.ship == ships[2] and not q.dead_(): _send(q, Vector2.UP, "ship")
		for q in barrels: if q.ship == ships[2]: q.on = false
		w.emit("sunk", {"p": Vector2(390, 8), "i": 2, "name": ships[2].name, "n": sunk}); return
	if pl.dead or f != null or pl.flung > 0.0 and pl.safe > 0.0: return
	if g < 0.8 and pl.hurt(Vector2(pl.p.x - 1.0, pl.p.y), "fire"): storm.x -= N.back; storm.v = 0.0; pl.v = Vector2(17.0, 15.0); pl.stun = 0.0; chain = 0
	elif g < 0.0: pl.p.x = storm.x; pl.v.x = maxf(pl.v.x, 12.0)
func _rain(dt: float, pl) -> void:
	if storm.on and not quiet and not pl.dead and pl.p.x < ships[2].x1 - 8.0:
		rain_t -= dt; if rain_t <= 0.0:
			rain_t = M.rain[hard()]; var x: float = pl.p.x + 9.5 + rng.randf_range(-1.5, 4.5); var y: float = w.floor_under(x, 30.0); if y > 0.0: var q := Rain.new(); q.p = Vector2(x, y); rains.append(q); w.emit("rain_tell", {"p": q.p, "for": M.rain_tell[hard()]})
	for q in rains.duplicate():
		q.t += dt; if q.t < M.rain_tell[hard()]: continue
		rains.erase(q); if pl.p.distance_to(q.p + Vector2(0, 0.7)) < M.rain_r and not pl.dead and f == null: pl.hurt(q.p, "rain")
		blast(q.p, M.rain_r + 0.6, 1.0, "rain")

# ------------------------------------------------------------------ the great gun: THREAD turns its ball round
func _great(dt: float, pl) -> void:
	var o: Ship = ships[LAST]; if o.gone or not great.on: great_an.on = false; return
	great.t += dt; var b := great.ball
	if b == null:
		great_an.on = false; if quiet or not o.seen or o.wave < WAVES.size() or guns_left(o) > 0 or alive(o) > 2 or pl.dead: great.t = minf(great.t, 0.3); great.st = "still"; return
		if great.st == "still" and great.t > 0.9: great.st = "tell"; great.t = 0.0; w.emit("great_tell", {"p": great.p, "for": M.great_tell})
		elif great.st == "tell" and great.t > M.great_tell:
			great.st = "still"; great.t = 0.0; b = shell(great.p + Vector2(-5.0, 0.2), Vector2(-M.great_v, 0.0), great); b.big = true; great.ball = b; great_an.p = b.p; great_an.on = true; great_an.cool = 0.0; w.emit("great", {"p": b.p})
		return
	b.t += dt; if b.spin >= 0.0: return
	if b.back:
		b.v = (great.p - b.p).normalized() * 52.0; b.p += b.v * dt; if b.p.distance_to(great.p) < 2.6: _burst_ball(b); great.on = false; w.emit("great_down", {"p": great.p}); blast(great.p, 7.0, 9.0, "ship")
		return
	b.v.y = clampf((pl.p.y + 1.6 - b.p.y) * 1.2, -3.0, 3.0); b.p += b.v * dt; b.p.y = maxf(b.p.y, o.y + 2.2); great_an.p = b.p + Vector2(0, 0.0); great_an.v = b.v; great_an.on = true
	if pl.a == null and pl.wish and not pl.dead and b.p.distance_to(pl.p) < 12.0 or pl.a == great_an:      # he need not aim: it is as big as a house
		pl._end(); pl.a = great_an; b.spin = 0.0; b.a0 = (b.p - pl.p).angle(); great.t = 0.0; w.emit("hold", {"p": b.p}); return
	if f != b and not pl.dead and b.p.distance_to(pl.p) < 2.5: if pl.hurt(b.p, "great"): _burst_ball(b); blast(b.p, 4.0, 1.0, "gun"); return
	if b.p.x < o.x0 - 8.0 or b.p.x < pl.p.x - 16.0: _burst_ball(b); blast(b.p, 4.0, 1.0, "gun")
func _burst_ball(b: Shell) -> void: b.on = false; shells.erase(b); great.ball = null; great.t = -0.6; great.st = "still"; great_an.on = false
func _turn(pl, dt: float) -> void:      # it goes once round him
	var b := great.ball; b.spin += dt; var u := clampf(b.spin / M.spin, 0, 1); var r := lerpf(maxf(b.p.distance_to(pl.p), 3.0), 5.6, 1.0 - exp(-9.0 * dt)); var a := b.a0 + TAU * 1.0 * u * u * (1.6 - 0.6 * u); var was := b.p
	pl.v = Vector2(0, 2.0 * (1.0 - u)); pl.p.y += pl.v.y * dt; pl.ground = false; pl.safe = maxf(pl.safe, 0.4); b.p = pl.p + Vector2.from_angle(a) * r; b.v = (b.p - was) / dt; great_an.p = b.p; pl.face = 1.0; pl.taut = true; pl.a = great_an
	for q in foes: if not q.dead_() and q.p.distance_to(b.p) < 2.4: blow(q, 9.0, b.v.normalized(), "body")
	if b.spin < M.spin: return
	b.spin = -1.0; b.back = true; pl.a = null; great_an.on = false; pl.wish = false; pl.v = Vector2(-4.0, 11.0); pl.dash_ok = true; chain += 1; chain_t = 0.0; best_chain = maxi(best_chain, chain); w.emit("return", {"p": b.p, "to": great.p})

# ------------------------------------------------------------------ he falls: the whale throws him up again
func _left(x: float) -> Ship:      # a ship he has passed and not sunk: there he goes back
	for o in ships: if not o.gone and o.i != 2 and o.x1 < x: return o
	return null
func _fall(pl) -> void:
	if pl.dead or f != null or thru >= 0.0 or pl.p.y > sea(pl.p.x) or pl.flung > 0.0 and pl.v.y > 0.0: return
	var x: float = pl.p.x; fell = [x, fell[1] + 1] if absf(fell[0] - x) < 14.0 else [x, 1]; tosses += 1; dry += 1; pl.falls += 1; chain = 0; whale.tail = 0.9; whale.tail_at = pl.p
	var to := Vector2(-4, 0)
	var back := _left(x); if back: to = Vector2(maxf(back.x1 - 9.0, x - 40.0), back.decks[-1].r.end.y)
	if x > 9.0: for o in ships:
		if o.gone or back: continue
		for q in o.decks: if q.on and to.x < 0.0 and q.r.end.x > x + 1.5 and (o.i != 2 or not storm.on or q.r.position.x > storm.x + 9.0): to = Vector2(clampf(x + 4.0, q.r.position.x + 1.5, q.r.end.x - 1.5), q.r.end.y)
	if to.x < 0.0 and x > 9.0: var o = ships.filter(func(q): return not q.gone); if o.size(): to = Vector2(clampf(x, o[-1].x0 + 3.0, o[-1].x1 - 3.0), o[-1].solids[0].r.end.y)
	if storm.on: storm.x = minf(storm.x, to.x - 15.0)
	var far: bool = to.x - x > 24.0; if far:      # between two ships: up to the next kite, HIT does the rest
		var k = null; for q in kites: if q.home.x > x + 4.0 and k == null: k = q
		if k: to = k.home + Vector2(-2.0, -1.0)
	for q in kites: if q.home.x > x - 6.0 and q.home.x < to.x + 4.0: q.on = _free_way(q)
	pl.a = null; pl.stun = 0.0; pl.p.y = sea(x) + 0.1; pl.throw_to(to, 3.0 if far else 6.0); pl.tossed = true; pl.rise_ok = true; w.emit("toss", {"p": pl.p, "n": fell[1]})
	if dry > [6, 4, 2][hard()]: dry = 0; var v: Vector2 = pl.v; pl.safe = 0.0; if pl.hurt(pl.p + Vector2(0, -1), "sea"): pl.v = v; pl.stun = 0.0
func targets() -> Array: return []      # an ordinary blow finds nobody: whoever is in reach is struck by the flash
