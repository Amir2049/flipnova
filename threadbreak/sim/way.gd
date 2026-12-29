extends RefCounted
# THE WAY TO HIM (12.0): one city from x -700 to SEVER's roof. Owned by sim/duel.gd (`way`). Render-free, fixed steps. Design: docs/2026-12-29-the-way.md
#   on      he is on the way: SEVER is a figure far off, the small ones (sim/puppets.gd) and the living thread (sim/weave.gd) work as in the king's world, sim/duel.gd `at` stays 0
#   shade   his shadow fights with the first strokes of sim/blade.gd in a place of its own
#   still   the duel has begun, SEVER waits until you come
const T := preload("res://sim/tune.gd")
const BEATS := [{"k": "city", "type": "teach", "loud": 0.1, "x": -700.0}, {"k": "thread", "type": "teach", "loud": 0.3, "x": -606.0}, {"k": "first", "type": "teach", "loud": 0.4, "x": -553.0}, {"k": "street", "type": "test", "loud": 0.55, "x": -492.0}, {"k": "view", "type": "rest", "loud": 0.1, "x": -430.0}, {"k": "over", "type": "test", "loud": 0.55, "x": -400.0},
	{"k": "calm", "type": "rest", "loud": 0.15, "x": -312.0}, {"k": "tower", "type": "test", "loud": 0.9, "x": -294.0}, {"k": "land", "type": "rest", "loud": 0.1, "x": -170.0}, {"k": "waves", "type": "test", "loud": 0.7, "x": -161.0}, {"k": "shade", "type": "test", "loud": 0.8, "x": -112.0}, {"k": "last", "type": "rest", "loud": 0.1, "x": -82.0}, {"k": "sever", "type": "climax", "loud": 1.0, "x": -20.0}]
## roofs [x0, x1, y]
const ROOFS := [[-704.0, -662.0, 0.0], [-658.0, -635.8, 1.5], [-632.0, -608.0, 0.5], [-594.0, -580.0, 0.0], [-553.0, -528.0, 1.0], [-524.0, -496.0, 0.0], [-492.0, -458.0, 2.0], [-430.0, -402.0, 5.0], [-363.0, -338.0, 2.0], [-312.0, -296.5, 3.0], [-170.0, -118.0, 2.0], [-114.0, -84.0, 1.0], [-45.0, -26.0, 2.5]]
const BLOCKS := [[-684.0, -681.6, 0.0, 1.2], [-622.0, -619.0, 0.5, 1.8], [-650.0, -646.0, 1.5, 2.9], [-419.0, -416.0, 5.0, 6.2]]
const RINGS := [[-601.0, 10.5], [-573.0, 10.5], [-561.5, 11.0], [-449.5, 13.0], [-438.0, 13.0], [-395.0, 15.0], [-383.0, 14.6], [-371.0, 14.0], [-331.0, 12.5], [-320.0, 13.0], [-189.0, 14.0], [-178.0, 13.0], [-77.0, 11.5], [-65.0, 12.8], [-53.0, 12.0]]
const HANGER := -383.0      # the ring here is no ring: it is what hangs on one of them
const BRIDGE := [-458.0, -442.0, 2.0]
const CHECKS := [[-697.0, 0.0], [-551.0, 1.0], [-427.0, 5.0], [-310.0, 3.0], [-168.0, 2.0], [-112.0, 1.0], [-43.0, 2.5]]
## who stands where: [x0, x1, floor, [[kind, x, (high)]]] as in sim/puppets.gd WAY
const WHO := [[-553.0, -528.0, 1.0, [["sword", -536.0]]], [-524.0, -496.0, 0.0, [["sword", -507.0], ["sword", -502.0]]], [-388.0, -378.0, 7.2, [["hang", -383.0]]], [-363.0, -338.0, 2.0, [["drop", -352.0], ["sword", -345.0]]]]
const FIGHT := {"x0": -169.0, "x1": -119.0, "y": 2.0, "from": -160.0, "gate": -118.6, "rest": 0.9, "waves": [[["sword", -146.0], ["sword", -140.0]], [["shield", -138.0]], [["sword", -150.0], ["drop", -143.0], ["sword", -135.0], ["shield", -131.0]]]}
const TOWER := {"from": -293.0, "lead": 13.0, "v": [6.6, 7.8, 8.8], "back": 19.0, "floors": [[-294.0, -283.0, 3.4], [-280.5, -271.0, 4.4], [-268.0, -258.0, 2.8], [-255.0, -246.0, 4.4], [-243.0, -233.0, 3.2], [-230.0, -221.0, 5.0], [-218.0, -208.0, 3.6], [-205.0, -196.0, 5.0]]}
const SHADE := {"name": "HIS SHADOW", "x0": -114.0, "x1": -84.0, "floor": [[-114, -84, 1]], "rings": [], "start": [-110.0, 1.0], "him": [-91.0, 1.72], "hp": 230.0, "does": []}
const HP := [170.0, 230.0, 290.0]; const FAR := Vector2(-2000, -200)
var s; var w; var on := false; var shade := false; var still := false; var beaten := false; var bridge; var bits := []; var gate; var walls := []; var falling := false; var front := -999.0; var wave := -1; var wave_t := 0.0; var opened := false; var cuts := {}; var cut_t := -1.0; var gap := -999.0; var gap_n := 0; var roofs := []; var time := 0.0; var caught := 0.0; var rings := []; var stood = null
func setup(duel) -> void:
	s = duel; w = duel.w; for q in ROOFS: roofs.append(w.box(q[0], q[1], q[2] - 40.0, q[2], "solid"))
	for q in BLOCKS: w.box(q[0], q[1], q[2], q[3], "solid")
	bridge = w.box(BRIDGE[0], BRIDGE[1], BRIDGE[2] - 0.8, BRIDGE[2], "thin"); for q in TOWER.floors: bits.append(w.box(q[0], q[1], q[2] - 0.9, q[2], "thin"))
	gate = w.box(FIGHT.gate, FIGHT.gate + 0.5, FIGHT.y, FIGHT.y + 30.0, "door"); gate.on = false; for x in [SHADE.x0 - 0.5, SHADE.x1]: var g = w.box(x, x + 0.5, -4.0, 32.0, "door"); g.on = false; walls.append(g)
	for q in RINGS: if q[0] != HANGER: rings.append(w.anchor(q[0], q[1]))
	for q in CHECKS: w.checks.append(Vector2(q[0], q[1]))
func place() -> Dictionary: return SHADE
## he begins at checkpoint k of the way
func enter(k: int) -> void:
	on = true; shade = false; still = false; beaten = k > 5; time = 0.0; var x: float = CHECKS[k][0]; for b in bits: b.on = true; b.shake = 0.0
	bridge.on = x > BRIDGE[0] - 60.0 or true; bridge.shake = 0.0; falling = false; front = TOWER.from - TOWER.lead; wave = -1; wave_t = 0.0; opened = x > FIGHT.x0 + 20.0; gate.on = false; walls[0].on = false; walls[1].on = false; cuts = {}; cut_t = -1.0; gap = -999.0; gap_n = 0; stood = null; caught = 0.0
	w.puppets.clear(); w.puppets.groups.clear(); for q in WHO: w.puppets.groups.append({"q": q, "awake": false, "done": q[1] < x})
	away()
func leave() -> void: on = false; shade = false; still = false; w.puppets.clear(); w.puppets.groups.clear(); gate.on = false; for g in walls: g.on = false
func away() -> void: var h = s.him; h.p = FAR; h.st = "far"; h.t = 0.0; h.v = Vector2.ZERO; s.lines.clear(); s.plan.clear(); s.arm.fresh(); s.pos = 0.0; s.gift = 0.0; s.ended = false
func reached(k: int, pl) -> bool: return on and not shade and pl.ground and pl.p.x > CHECKS[k][0] - 0.5 and (k < 5 or opened) and (k < 6 or beaten)
func loud() -> float:      # how loud it may be here: 0 to 1, for the picture and the sounds
	if not on: return 1.0
	if s.pl_ == null: return 0.1
	var v := 0.1; for b in BEATS: if s.pl_.p.x >= b.x: v = b.loud
	return v if not (v == 0.7 and opened) else 0.2
## s until something can be met, and where
func ring() -> Array: return w.puppets.coming(s.pl_) if s.pl_ != null else [INF, Vector2.ZERO]

func tick(dt: float, pl) -> void:
	time += dt; caught = maxf(0.0, caught - dt); _street(dt, pl); _tower(dt, pl); _waves(dt, pl); _fall(pl)
	if not beaten and not shade and opened and pl.ground and pl.p.x > SHADE.x0 + 5.0 and not pl.dead: _step_out()
	if pl.ground and pl.p.x > -19.8 and pl.p.x < -6.0: _arrive(pl)
# ------------------------------------------------------------------ the cut street: his line comes down where you will be, then the bridge goes
const STREET := [[-486.0, -477.5, 92.0], [-478.5, -469.0, 80.0], [-471.0, -461.5, 100.0]]
func _once(k: String) -> bool:
	if cuts.has(k): return false
	cuts[k] = time; return true
func _street(_dt: float, pl) -> void:
	var tell: float = s.M.tell[s.hard()] * 1.25
	for i in STREET.size(): var q: Array = STREET[i]; if pl.p.x > q[0] and pl.p.x < q[1] + 6.0 and _once("s%d" % i): s.cut(Vector2(q[1], 3.0), Vector2.from_angle(deg_to_rad(q[2])), tell); if i == 0: w.emit("far_cut", {"p": Vector2(-430, 30)})
	if pl.p.x > BRIDGE[0] + 1.5 and pl.p.x < BRIDGE[1] and _once("bridge"): s.cut(Vector2(-449.0, 2.0), Vector2.from_angle(deg_to_rad(62.0)), tell); cut_t = tell
	if cut_t > 0.0:
		bridge.shake = 1.0; cut_t -= _dt; if cut_t <= 0.0: bridge.on = false; bridge.shake = 0.0; w.emit("bridge", {"p": Vector2(-450.0, 2.0), "r": bridge.r})
	if pl.p.x > -424.0 and _once("view"): w.emit("view", {"p": pl.p})
# ------------------------------------------------------------------ the tower falls behind him
func _tower(dt: float, pl) -> void:
	if not falling:
		if pl.p.x > TOWER.from + 1.0 and pl.p.x < TOWER.floors[-1][0] and _once("tower"): falling = true; front = pl.p.x - TOWER.lead; w.emit("tower_go", {"p": Vector2(front, 8.0)})
		return
	front = maxf(front + TOWER.v[s.hard()] * dt, pl.p.x - TOWER.back); front = minf(front, -194.0)
	for i in bits.size():
		var b = bits[i]; if not b.on: continue
		b.shake = clampf((front + 6.0 - b.r.position.x) / 6.0, 0.0, 1.0); if front > b.r.end.x - 1.0: b.on = false; b.shake = 0.0; w.emit("tower_bit", {"p": b.r.get_center(), "r": b.r, "i": i})
	if pl.p.x < front + 0.6 and pl.p.x > TOWER.floors[0][0] - 2.0 and caught <= 0.0 and not pl.dead and pl.flung <= 0.0:
		caught = 1.6; if s.hard() > 0 and pl.safe <= 0.0: pl.hurt(Vector2(front - 1.0, pl.p.y), "tower")
		if not pl.dead: _toss(pl, _ahead(front + 11.0), 6.0)
	if pl.p.x > ROOFS[10][0] and pl.ground: falling = false; for b in bits: if b.on: b.on = false; w.emit("tower_bit", {"p": b.r.get_center(), "r": b.r, "i": bits.find(b)})
	if not falling: w.emit("tower_end", {"p": pl.p})
func _ahead(x: float) -> Vector2:
	for b in bits + [roofs[10]]: if b.on and b.r.end.x > x + 1.5: return Vector2(maxf(x, b.r.position.x + 1.8), b.r.end.y)
	return Vector2(ROOFS[10][0] + 2.0, ROOFS[10][2])
# ------------------------------------------------------------------ three waves behind his line
func _waves(dt: float, pl) -> void:
	if opened: return
	if wave < 0:
		if pl.p.x > FIGHT.from and pl.ground and not pl.dead: gate.on = true; wave_t = 0.0; w.puppets.clear(); w.emit("gate", {"p": Vector2(FIGHT.gate, 6.0)}); _send()
		return
	if not w.puppets.alive().is_empty() or w.puppets.list.any(func(q): return q.st == "mate"): wave_t = 0.0; return
	wave_t += dt; if wave_t < FIGHT.rest: return
	wave_t = 0.0; if wave + 1 < FIGHT.waves.size(): _send(); return
	opened = true; gate.on = false; if pl.hearts < pl.most: pl.hearts += 1
	w.emit("gate_open", {"p": Vector2(FIGHT.gate, 6.0)})
func _send() -> void:
	wave += 1; var who: Array = FIGHT.waves[wave]; var n: int = who.size(); if n > 1: n -= int(w.ease == 0) + int(n > 3 and w.ease == 1)
	for i in n: w.puppets.put(who[i][0], who[i][1], FIGHT.y, FIGHT.x0, FIGHT.x1, 11.0).eager = true
	w.emit("wave", {"n": wave + 1, "of": FIGHT.waves.size(), "p": Vector2(who[0][1], FIGHT.y)})
# ------------------------------------------------------------------ his shadow
func _step_out() -> void:
	shade = true; walls[0].on = true; walls[1].on = true; var h = s.him; h.p = Vector2(SHADE.him[0], SHADE.him[1]); h.v = Vector2.ZERO; h.HP = HP[s.hard()]; h.hp = h.HP; h.n = 0; h.st = "drift"; h.t = 0.0; h.until = 1.2; h.sent = false; s.arm.fresh(); s.pos = 0.0; s.par = 0.0; s.gift = 0.0; s.ended = false; s.knot = 0.0; w.emit("shade", {"p": h.p})
func fallen() -> void:
	shade = false; beaten = true; walls[0].on = false; walls[1].on = false; var at: Vector2 = s.him.p; away(); s.knot = 0.0; if s.pl_.hearts < s.pl_.most: s.pl_.hearts += 1
	w.emit("shade_down", {"p": at})
# ------------------------------------------------------------------ and there he is
func _arrive(pl) -> void: leave(); s._enter(0); still = true; w.emit("arrive", {"p": pl.p, "him": s.him.p})
func waits(pl) -> void: if still and pl.p.x > -4.0: still = false; s.him.until = s.him.t + 0.35; w.emit("place", {"i": 0, "name": "SEVER", "p": pl.p})
# ------------------------------------------------------------------ a fall: his thread throws him back, the third time over the gap
func _fall(pl) -> void:
	if pl.ground and pl.ground_s: stood = pl.ground_s
	if pl.dead or pl.p.y > _low(pl.p.x) or pl.lift_t > 0.0 or pl.flung > 0.0 and pl.v.y > 0.0: return
	if absf(gap - pl.p.x) < 26.0: gap_n += 1
	else: gap = pl.p.x; gap_n = 1
	var to := _back(pl.p.x); if gap_n >= 3: gap_n = 0; to = _on(pl.p.x)
	s.tosses += 1; pl.stun = 0.0; pl.lift_to(to, gap_n == 0); w.emit("toss", {"p": pl.p, "n": gap_n, "soft": true})
func _low(x: float) -> float:
	var y := 9.0; for q in ROOFS + TOWER.floors: if x > q[0] - 34.0 and x < q[1] + 34.0: y = minf(y, q[2])
	return y - 8.5
func _back(x: float) -> Vector2:
	var best = null; for b in roofs + bits + [bridge]: if b.on and b.r.position.x < x + 0.5 and (best == null or b.r.end.x > best.r.end.x): best = b
	return Vector2(clampf(x, best.r.position.x + 1.2, best.r.end.x - 1.6), best.r.end.y) if best else Vector2(CHECKS[0][0], CHECKS[0][1])
func _on(x: float) -> Vector2:
	var best = null; for b in roofs + bits: if b.on and b.r.position.x > x - 0.5 and (best == null or b.r.position.x < best.r.position.x): best = b
	return Vector2(best.r.position.x + 1.8, best.r.end.y) if best else Vector2(-18.0, 3.6)
func _toss(pl, to: Vector2, high: float) -> void: pl.a = null; pl.wv.drop(); pl.stun = 0.0; s.tosses += 1; pl.throw_to(to, high); pl.tossed = true; pl.rise_ok = true; w.emit("toss", {"p": pl.p, "n": gap_n})
