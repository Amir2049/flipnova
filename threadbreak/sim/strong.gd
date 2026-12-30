extends RefCounted
# THE TWO STRONG ONES (13.0) between the way and the king: BIG JAW on the ledge, LADY POINT before the hall. Render-free. Plan: docs/2026-12-30-inside-the-theatre.md
#   They have no life, they have three KNOTS. Blows wear down the balance; when it is gone he kneels, and then THREAD takes him like anybody else: thrown, over the shoulder, down from above, or beaten while he kneels = a knot
#   His own men are the best thing to throw at him. Each of their blows has a warning and one plain answer; the great ones leave them open
# They stand in puppets.list like the small ones (whirl, throw and blades find them there); what they think and feel is here.
const T := preload("res://sim/tune.gd")
const PLACE := [{"kind": "jaw", "x0": -288.0, "x1": -246.0, "y": -44.0, "wait": -254.0, "from": -280.0, "past": -262.0}, {"kind": "point", "x0": 437.0, "x1": 474.0, "y": 4.0, "wait": 465.0, "from": 446.0, "past": 446.0}]
const NAME := {"jaw": "BIG JAW", "point": "LADY POINT"}; const HALF := {"jaw": Vector2(1.15, 1.75), "point": Vector2(0.55, 1.35)}
const KNOTS := 3; const FULL := 100.0
const TELL := {"smash": 0.85, "swat": 0.62, "ram": 0.90, "snap": 0.50, "twirl": 0.70, "leap": 0.72, "pins": 0.70}; const REST := {"smash": 1.35, "swat": 0.9, "ram": 2.0, "snap": 0.8, "twirl": 0.85, "leap": 1.15, "pins": 0.7}
const WHY := {"smash": "jaw", "swat": "swat", "ram": "jaw", "snap": "swat", "twirl": "twirl", "leap": "point", "pins": "pin"}; const COST := 2
const N := {"open": 4.2, "beaten": 85.0, "calm": 5.0, "steady": 2.0, "wall": 38.0, "met": 28.0, "back": 16.0, "light": 0.22, "heavy": 0.55, "body": 1.6, "down": 0.95, "up_bal": 35.0, "again": 0.46, "wave": 13.0, "wave_t": 0.75, "wave_h": 0.75, "wave_in": 0.12, "window": 16.0, "ram": 17.0, "twirl": 12.5, "twirl_t": 0.85, "leap_t": 0.42, "pin_v": 19.0, "flip": 6.0, "flip_t": 0.36, "call": 7.0, "roar": 0.9}
const EASE_T := [1.3, 1.0, 0.86]; const EASE_R := [1.35, 1.0, 0.82]; const THINK := [0.9, 0.55, 0.36]
const THROWN := ["flail", "prop", "clash", "hurl", "slam", "driver", "meteor"]      # what comes with a body in it
var w; var q = null; var i := -1; var at := {}; var done := [false, false]; var walls := []; var rng := RandomNumberGenerator.new()
var move := ""; var past := []; var more := 0; var from := 0.0; var to_x := 0.0; var lock := false; var waves := []; var pins := []; var shot := 0; var called := 0.0; var row := 0; var row_t := 9.0; var beaten := 0.0; var quiet := 9.0; var hit_ := false; var window := 0.0; var above := 0; var think := 0.0
func build() -> void: for p in PLACE: walls.append([_wall(p.x0 - 1.0, p.y), _wall(p.x1, p.y)])
func _wall(x: float, y: float) -> Object: var s = w.box(x, x + 1.0, y, y + 30.0, "drape"); s.on = false; s.slick = true; return s
func strong(z) -> bool: return z != null and z.kind in NAME
## 14.0: who falls against a strong one has not to fight his small ones again
var seen := [false, false]
func again(x: float) -> void:
	for k in PLACE.size(): if x < PLACE[k].x0 - 60.0: seen[k] = false
	_curtain(false); if q: w.puppets.list.erase(q); w.director.done(q)
	q = null; i = -1; waves.clear(); pins.clear(); for k in PLACE.size(): done[k] = x > PLACE[k].x1
func _curtain(on: bool) -> void:
	for k in walls.size(): for s in walls[k]: s.on = on and k == i
func tell_of(m: String) -> float: return TELL[m] * EASE_T[w.ease]
func rest_of(m: String) -> float: return REST[m] * EASE_R[w.ease]
func phase() -> int: return KNOTS - q.knots if q else 0

func wake(k: int) -> void:
	seen[k] = true; i = k; at = PLACE[k]; rng.seed = 7 + k; q = w.puppets.put(at.kind, at.wait, at.y, at.x0 + 0.3, at.x1 - 0.3); q.half = HALF[at.kind]; q.knots = KNOTS; q.bal = 0.0; q.p = Vector2(at.wait, at.y + q.half.y + 15.0); q.pp = q.p; q.st = "come"; q.t = 0.0; q.face = -1.0
	move = ""; past.clear(); more = 0; waves.clear(); pins.clear(); called = 0.0; row = 0; beaten = 0.0; quiet = 9.0; think = 0.3; _curtain(true); w.emit("strong_in", {"p": Vector2(at.wait, at.y), "k": at.kind, "x0": at.x0, "x1": at.x1})
func tick(dt: float, pl) -> void:
	for k in PLACE.size():
		var p: Dictionary = PLACE[k]; if q or done[k] or pl.dead or pl.lift_t > 0 or pl.p.x < p.from or pl.p.x > p.x1 or absf(pl.p.y - p.y) > 14.0: continue
		if pl.p.x > (p.x1 - 3.0 if w.has("hold") else p.past) or not w.puppets.list.any(func(z): return z.up() and z.p.x > p.x0 - 10 and z.p.x < p.x1 + 8): wake(k)
	if q == null: return
	if pl.p.x < at.x0 + 0.5 and pl.p.x > at.x0 - 3.0 or pl.p.x > at.x1 - 0.5 and pl.p.x < at.x1 + 3.0: pl.p.x = clampf(pl.p.x, at.x0 + 0.5, at.x1 - 0.5); if absf(pl.v.x) > 0.0 and signf(pl.v.x) == signf(pl.p.x - (at.x0 + at.x1) * 0.5): pl.v.x = 0.0      # nobody whirls himself through the curtain
	_push(pl); quiet += dt; row_t += dt; called += dt * float(_men().is_empty()); if quiet > N.steady and q.st != "open": q.bal = maxf(0.0, q.bal - N.calm * dt)
	for z in range(waves.size() - 1, -1, -1):
		var v: Dictionary = waves[z]; v.t += dt; if v.t < 0: continue
		v.x += v.d * N.wave * dt; if v.t > N.wave_t or v.x < at.x0 or v.x > at.x1: waves.remove_at(z); continue
		if Rect2(v.x - 0.35, at.y, 0.7, N.wave_h).intersects(pl.body()): pl.hurt(Vector2(v.x - v.d, at.y), "jaw")
	for z in range(pins.size() - 1, -1, -1):
		var v: Dictionary = pins[z]; v.p += v.v * dt; v.t += dt; if v.p.x < at.x0 or v.p.x > at.x1 or v.p.y < at.y or v.t > 2.0: pins.remove_at(z); w.emit("pin_stuck", {"p": v.p}); continue
		if v.ours:
			if q.rect().grow(0.3).has_point(v.p): pins.remove_at(z); shove(N.back); w.emit("strong_hit", {"p": v.p, "d": v.v.normalized(), "dmg": N.back, "heavy": false, "why": "pin", "stop": 0.04, "bal": q.bal})
		elif Rect2(v.p - Vector2(0.35, 0.14), Vector2(0.7, 0.28)).intersects(pl.body()):
			var g: float = pl.parry_t; pl.hurt(v.p, "pin"); if g > 0 and pl.parry_t <= 0: v.ours = true; v.v = Vector2(-v.v.x, 0.0) * 1.4
			else: pins.remove_at(z)
## he is a body: one does not stand inside him. Only over him, or through him with DASH
func _push(pl) -> void:
	if q.st not in ["wait", "tell", "rest", "dazed", "open", "roar", "down"] or pl.dash_t > 0 or pl.wv.q == q or pl.a != null: return
	var d: float = pl.p.x - q.p.x; var need: float = q.half.x + 0.42 - absf(d); if need <= 0.0 or pl.p.y - T.HY > q.p.y + q.half.y * 0.8: return
	var s: float = signf(d) if absf(d) > 0.02 else -q.face; pl.p.x += s * need; if pl.v.x * s < 0: pl.v.x = 0.0
	if pl.p.x < at.x0 + 0.5 or pl.p.x > at.x1 - 0.5: pl.p.x = clampf(pl.p.x, at.x0 + 0.5, at.x1 - 0.5); q.p.x = pl.p.x - s * (q.half.x + 0.42)
func _men() -> Array: return w.puppets.list.filter(func(z): return z != q and z.up() and z.p.x > at.x0 - 1 and z.p.x < at.x1 + 1)
# ------------------------------------------------------------------ one step of his. Called by puppets.gd in place of what the small ones do
func one(dt: float, pl) -> void:
	q.pp = q.p; q.t += dt; q.hurt_t = maxf(0.0, q.hurt_t - dt); var lo: float = q.y + q.half.y; var dx: float = pl.p.x - q.p.x
	match q.st:
		"come":
			q.p.y = maxf(lo, q.p.y - 30.0 * dt); if q.p.y <= lo + 0.01: q.st = "roar"; q.t = 0.0; w.emit("strong_land", {"p": Vector2(q.p.x, q.y), "k": q.kind})
		"roar": q.v = Vector2.ZERO; _look(dx); if q.t > N.roar: _calm(0.1)
		"wait": _wait(dt, pl, dx)
		"tell": _warn(dt, pl, dx)
		"live": _live(dt, pl)
		"rest", "dazed": q.v.x = move_toward(q.v.x, 0, 30 * dt); _go(dt); if q.t > ((rest_of(move) * (2.1 if q.st == "dazed" and move == "twirl" else 1.0)) if move != "" else 0.8): _calm()
		"open":
			q.v.x = move_toward(q.v.x, 0, 20 * dt); _go(dt); q.p.y = maxf(lo, q.p.y - 12 * dt); if q.t > N.open * EASE_R[w.ease]: q.bal = N.up_bal; beaten = 0.0; w.emit("strong_up", {"p": q.p}); _calm(0.2)
		"air": q.v.y -= 26.0 * dt; q.p += q.v * dt; q.p.x = clampf(q.p.x, at.x0 + q.half.x, at.x1 - q.half.x); if q.p.y <= lo: q.p.y = lo; q.st = "open"; q.t = 1.0; q.v = Vector2.ZERO      # he slipped off the thread: he still kneels
		"hurl":
			if q.p.x < at.x0 + q.half.x or q.p.x > at.x1 - q.half.x: q.p.x = clampf(q.p.x, at.x0 + q.half.x, at.x1 - q.half.x); w.puppets._bump(q, 0.0, "wall"); return
			w.puppets._hurl(q, dt, lo)
		"down": q.v.x = move_toward(q.v.x, 0, 26 * dt); _go(dt); q.p.y = move_toward(q.p.y, lo, 20 * dt); if q.t > N.down: q.grabs = 0; _calm(0.15)
		"flip":
			q.p.x = clampf(q.p.x + q.v.x * dt, at.x0 + q.half.x, at.x1 - q.half.x); q.p.y = lo + 1.6 * sin(PI * clampf(q.t / N.flip_t, 0, 1)); if q.t > N.flip_t: q.p.y = lo; q.st = "wait"; q.t = 0.0; think = 0.0; begin("twirl")
func _go(dt: float) -> void: q.p.x = clampf(q.p.x + q.v.x * dt, at.x0 + q.half.x, at.x1 - q.half.x)
func _look(dx: float) -> void: if absf(dx) > 0.2: q.face = signf(dx)
func _calm(extra := 0.0) -> void: q.st = "wait"; q.t = 0.0; q.v = Vector2.ZERO; move = ""; more = 0; think = THINK[w.ease] * (1.0 - 0.18 * phase()) + extra; w.director.done(q)
func _wait(dt: float, pl, dx: float) -> void:
	_look(dx); var keep: float = 3.2 if q.kind == "jaw" else 6.0; var go: float = 2.8 if q.kind == "jaw" else 6.5; q.v.x = clampf((absf(dx) - keep) * signf(dx) * 3.0, -go, go); _go(dt)
	if q.t < think or pl.dead or pl.lift_t > 0: return
	if called > N.call or phase() > 0 and called > N.call * 0.6: if q.kind == "jaw" or phase() > 0: _call(pl)
	if q.t < think or q.t < 0: return
	var m := choose(absf(dx), absf(pl.p.y - q.p.y)); if w.director.has(q) or w.director.take(q, "strong", zone(m)): begin(m)
## by how far away he is; never the same three times
func choose(d: float, _up := 0.0) -> String:
	if q.kind == "jaw" and above >= 2: return "snap"      # who hops about over his head is bitten: he snaps upward
	var c: Array
	if q.kind == "jaw": c = ["smash", "swat", "smash", "swat"] if d < 5.2 else ["ram", "ram", "smash"] if d < 9 else ["ram"]
	else: c = ["twirl", "leap", "twirl"] if d < 5.0 else ["leap", "pins", "twirl"] if d < 11.0 else ["pins", "leap"]
	if past.size() > 1 and past[-1] == past[-2]: c = c.filter(func(k): return k != past[-1])
	if c.is_empty(): c = ["smash", "ram"].filter(func(k): return k != past[-1]) if q.kind == "jaw" else ["twirl", "leap", "pins"].filter(func(k): return k != past[-1])
	return c[rng.randi() % c.size()]
func zone(m: String) -> Rect2:
	var y: float = q.y; match m:
		"smash": return Rect2(q.p.x + 0.5 if q.face > 0 else q.p.x - 4.4, y, 3.9, 2.4)
		"swat": return Rect2(q.p.x if q.face > 0 else q.p.x - 4.2, y + 0.2, 4.2, 1.5)
		"snap": return Rect2(q.p.x - 2.6, y + 1.5, 5.2, 3.4)
		"ram": return Rect2()      # there is always a way through it: DASH
		"twirl": return Rect2(q.p.x if q.face > 0 else q.p.x - 8.0, y + 0.1, 8.0, 1.5)
		"leap": return Rect2(w.me.p.x - 1.1, y, 2.2, 2.0)
	return Rect2()
func begin(m: String, quick := false) -> void:
	q.st = "tell"; q.t = 0.0; q.v = Vector2.ZERO; lock = false; if not quick: move = m; past.append(m); more = 1 if phase() > 0 and m in ["smash", "ram", "twirl", "leap"] and (phase() > 1 or m in ["smash", "twirl"]) else 0; q.t = 0.0
	if past.size() > 6: past.pop_front()
	window = 0.0; above = 0; q.quick = quick; to_x = w.me.p.x; if quick and m != "twirl" and m != "ram": _look(w.me.p.x - q.p.x)
	w.emit("strong_tell", {"p": q.p, "k": m, "for": _need(), "quick": quick})
func _need() -> float: return N.again * EASE_T[w.ease] if q.quick else tell_of(move)
func _warn(dt: float, pl, dx: float) -> void:
	var u: float = q.t / _need(); if u < 0.6: if not q.quick or move == "leap": _look(dx)
	if move == "leap": if u < 0.6: to_x = clampf(pl.p.x + pl.v.x * 0.1, at.x0 + 1.0, at.x1 - 1.0)
	if u >= 0.6 and not lock: lock = true; w.emit("strong_lock", {"p": Vector2(to_x if move == "leap" else q.p.x, q.y), "k": move})
	q.v.x = 0.0; _go(dt); if u < 1.0: return
	q.st = "live"; q.t = 0.0; hit_ = false; shot = 0; from = q.p.x; w.emit("strong_go", {"p": q.p, "k": move, "d": q.face})
	if move == "smash": var hx: float = q.p.x + q.face * 2.9; waves.append({"x": hx + 0.6, "d": 1.0, "t": -N.wave_in}); waves.append({"x": hx - 0.6, "d": -1.0, "t": -N.wave_in}); w.emit("strong_smash", {"p": Vector2(hx, q.y)})
func _hits(r: Rect2, pl) -> void:
	if hit_ or not r.intersects(pl.body()): return
	hit_ = true; pl.hurt(Vector2(q.p.x, r.get_center().y), WHY[move])
func _live(dt: float, pl) -> void:
	var y: float = q.y; match move:
		"smash": _hits(Rect2(q.p.x + 0.5 if q.face > 0 else q.p.x - 4.4, y, 3.9, 2.6), pl); if q.t > 0.10: _over()
		"swat": _hits(Rect2(q.p.x if q.face > 0 else q.p.x - 4.2, y + 0.2, 4.2, 1.5), pl); if q.t > 0.20 and q.st == "live": _over()
		"snap": _hits(zone("snap"), pl); if q.t > 0.22 and q.st == "live": _over()
		"ram":
			q.v.x = q.face * N.ram; var was: float = q.p.x; _go(dt); _hits(Rect2(q.p.x - 1.2, y, 2.4, 2.6), pl)
			if absf(q.p.x - was) < N.ram * dt * 0.5:
				w.emit("strong_wall", {"p": Vector2(q.p.x + q.face * q.half.x, q.p.y), "d": q.face, "last": more == 0}); q.face = -q.face
				if more > 0: more -= 1; begin("ram", true)
				else: q.st = "dazed"; q.t = 0.0; q.v = Vector2(q.face * 4.0, 0); shove(N.wall)
		"twirl":
			q.v.x = q.face * N.twirl; _go(dt); _hits(Rect2(q.p.x - 1.0, y + 0.15, 2.0, 1.4), pl); if q.st != "live" or q.t < N.twirl_t: return
			if more > 0: more -= 1; q.face = -q.face; begin("twirl", true)
			else: _over()
		"leap":
			var u := clampf(q.t / N.leap_t, 0, 1); q.p.x = lerpf(from, to_x, u); q.p.y = y + q.half.y + 5.0 * sin(PI * u); if u < 1.0: return
			q.p.y = y + q.half.y; w.emit("strong_stab", {"p": Vector2(to_x, y)}); _hits(Rect2(to_x - 1.1, y, 2.2, 1.7), pl); if more > 0: more -= 1; begin("leap", true)
			else: _over()
		"pins":
			if q.t > shot * 0.20 and shot < 3: shot += 1; pins.append({"p": Vector2(q.p.x + q.face * 0.8, y + 0.8), "v": Vector2(q.face * N.pin_v, 0.0), "t": 0.0, "ours": false}); w.emit("pin_go", {"p": pins[-1].p, "d": q.face})
			if q.t > 0.75: _over()
func _over() -> void:
	if more > 0: more -= 1; begin(move, true); return
	var dizzy: bool = move == "twirl" and not hit_; q.st = "dazed" if dizzy else "rest"; q.t = 0.0; q.v = Vector2.ZERO; w.director.done(q)      # turned and met nobody: her head turns on, and that is the time to hit
	if dizzy: w.emit("strong_dizzy", {"p": q.p})
## he pulls a string: two of the small ones come down. They are what one throws at him
func _call(pl) -> void:
	called = 0.0; var many: int = 2 if q.kind == "jaw" or w.ease == 0 else 1; w.emit("strong_call", {"p": q.p})
	for k in many: var x: float = clampf(pl.p.x + [6.0, -6.0][k], at.x0 + 1.5, at.x1 - 1.5); w.puppets.put("sword", x, at.y, at.x0 + 0.6, at.x1 - 0.6, 14.0)
# ------------------------------------------------------------------ what is done to him
func struck(z, o: Dictionary, dir: Vector2, p: Vector2, _part: String) -> void:
	if z != q or q.st in ["come", "roar", "down", "flip", "hurl", "snared"]: return
	quiet = 0.0; q.hurt_t = 0.18; q.struck_t = 0.0; var body: bool = o.id in THROWN; var soft: bool = q.st in ["rest", "dazed"] or dir.x * q.face > 0.3; var gain: float = o.stg * (N.body if body else 1.0 if soft else N.heavy if o.heavy else N.light)
	if not body and q.st != "open":      # fists alone get so far in one opening and no further: somebody thrown at him, or his own blow met, does the rest
		gain = minf(gain, maxf(0.6, N.window * (2.2 if q.st == "dazed" else 1.0) - window)); window += gain
	if q.st == "open":
		beaten += o.dmg; w.emit("strong_hit", {"p": p, "d": dir, "dmg": o.dmg, "heavy": true, "why": o.id, "stop": o.stop, "bal": FULL}); if beaten > N.beaten: knot("beaten")
		return
	w.emit("strong_hit", {"p": p, "d": dir, "dmg": gain, "heavy": o.heavy or body, "why": o.id, "stop": o.stop if soft or body else o.stop * 0.5, "bal": q.bal + gain, "dull": not soft and not body and not o.heavy}); shove(gain); if q == null or q.st in ["open", "live"] or body: return
	above += int(not w.me.ground)
	row = row + 1 if row_t < 0.9 else 1; row_t = 0.0; if row < 3 or q.st in ["dazed"]: return
	row = 0
	if q.kind == "point": _flip()
	elif q.st == "wait": think = 0.0      # he has had enough: his next blow comes at once
func _flip() -> void:
	var s := signf(q.p.x - w.me.p.x + 0.001); if q.p.x + s * N.flip > at.x1 - 1.0 or q.p.x + s * N.flip < at.x0 + 1.0: s = -s
	q.st = "flip"; q.t = 0.0; q.face = -s; q.v = Vector2(s * N.flip / N.flip_t, 0); w.director.done(q); w.emit("strong_flip", {"p": q.p, "d": s})
## his balance. Full = he kneels
func shove(k: float) -> void:
	if q == null or q.st in ["open", "down", "come", "snared", "hurl"]: return
	quiet = 0.0; q.bal = minf(FULL, q.bal + k); if q.bal < FULL: return
	q.st = "open"; q.t = 0.0; q.v = Vector2(-q.face * 3.0, 0); beaten = 0.0; more = 0; move = ""; q.grabs = 0; w.director.done(q); w.emit("strong_open", {"p": q.p, "k": q.kind})
func met() -> void: if q and q.st == "live": q.st = "rest"; q.t = -0.5; q.v = Vector2(-q.face * 5.0, 0); more = 0; w.director.done(q); shove(N.met)
func knot(why: String) -> void:
	if q == null: return
	q.knots -= 1; q.bal = 0.0; beaten = 0.0; called = maxf(called, N.call * 0.5); q.z = 0.0; w.emit("knot_off", {"p": q.p, "n": q.knots, "why": why, "k": q.kind}); w.director.done(q)
	if q.knots > 0: q.st = "down"; q.t = 0.0; q.v = Vector2(signf(q.v.x) * 5.0, 0.0); return
	var z = q; q = null; done[i] = true; _curtain(false); waves.clear(); pins.clear(); z.st = "gone"; z.done = true; var me = w.me; if me: me.hearts = me.most
	w.puppets.drop_all(); w.emit("strong_down", {"p": z.p, "k": z.kind, "v": z.v})
## for the gold star: what of his can be met, and when
func coming(pl) -> Array:
	if q == null or move not in ["swat", "twirl", "snap"] or q.st not in ["tell", "live"]: return [INF, Vector2.ZERO]
	var d: float = pl.p.x - q.p.x; if move == "snap": return [maxf(0.0, _need() - q.t) if q.st == "tell" else 0.0, q.p + Vector2(0, 2.0)] if absf(d) < 2.8 and pl.p.y - q.y > 1.4 and (q.st == "live" or _need() - q.t < 0.2) else [INF, Vector2.ZERO]
	if d * q.face < 0 or pl.p.y - q.y > 2.4: return [INF, Vector2.ZERO]
	var left: float = maxf(0.0, _need() - q.t) if q.st == "tell" else 0.0; if left > 0.2 or move == "swat" and absf(d) > 4.6: return [INF, Vector2.ZERO]
	return [left + (maxf(0.0, absf(d) - 1.3) / N.twirl if move == "twirl" else 0.0), pl.p + Vector2(-q.face * 1.2, 0.2)]
