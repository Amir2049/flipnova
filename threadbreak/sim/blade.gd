extends RefCounted
# HOW SEVER FIGHTS WITH HIS BODY (11.0). Render-free, fixed steps; owned by sim/duel.gd (`arm`), in the places with a floor. Design: docs/2026-12-29-blade-to-blade.md
#   he walks to you with his guard up ("drift"), strikes ("swing": told, live for a moment), then his guard is down ("open"). His balance full: "broken"
#   a ring closes on him = HIT meets the stroke.  a red shape on the floor = be elsewhere
const T := preload("res://sim/tune.gd")
## tell s until the first stroke (FAIR)   hits s after it, one for each stroke   live s   reach m in front   up, down m over and under him   step m he comes nearer before each   rest s his guard is down after it
## near, far m where he uses it   ban s before he may again   from: 0 at once, 1 below two thirds, 2 below a third   w how gladly   ans what helps   clip the poses (view/moves.gd)
const ATT := {
	"snip": {"tell": 0.70, "hits": [0.0, 0.36, 0.94], "live": 0.09, "reach": 3.5, "up": 1.9, "down": 1.9, "step": 1.7, "rest": 1.10, "near": 0.0, "far": 4.6, "ban": 0.0, "from": 0, "w": 4.0, "ans": ["parry", "dash", "away"], "clip": ["lash", "twin", "cross"]},
	"lunge": {"tell": 0.78, "hits": [0.0], "live": 0.17, "reach": 1.7, "up": 1.25, "down": 1.9, "step": 0.0, "go": 11.0, "rest": 1.15, "near": 2.2, "far": 11.0, "ban": 2.5, "from": 0, "w": 3.0, "ans": ["parry", "jump", "dash"], "clip": ["counter"]},
	"rise": {"tell": 0.56, "hits": [0.0], "live": 0.20, "reach": 1.9, "up": 2.4, "down": 0.6, "step": 0.0, "climb": 5.6, "rest": 1.05, "near": 0.0, "far": 5.0, "ban": 1.6, "from": 0, "w": 5.0, "ans": ["parry", "dash"], "clip": ["rise"], "above": true},
	"drop": {"tell": 0.98, "hits": [0.0], "live": 0.09, "reach": 2.3, "up": 2.4, "down": 1.8, "step": 0.0, "rest": 1.70, "near": 0.0, "far": 12.0, "ban": 7.0, "from": 0, "w": 1.6, "ans": ["jump", "dash"], "clip": ["meteor"], "red": true},
	"throw": {"tell": 0.74, "hits": [0.0], "live": 0.0, "reach": 0.0, "up": 0.0, "down": 0.0, "step": 0.0, "rest": 1.75, "near": 6.0, "far": 24.0, "ban": 6.0, "from": 0, "w": 2.4, "ans": ["parry", "jump", "dash"], "clip": ["hurl"]},
	"great": {"tell": 1.18, "hits": [0.0], "live": 0.11, "reach": 5.4, "up": 4.6, "down": 3.0, "step": 0.0, "rest": 1.95, "near": 0.0, "far": 5.0, "ban": 9.0, "from": 1, "w": 2.6, "ans": ["away", "dash"], "clip": ["hammer"], "red": true, "round": true},
	"riposte": {"tell": 0.44, "hits": [0.0], "live": 0.09, "reach": 3.8, "up": 1.9, "down": 1.9, "step": 1.4, "rest": 0.85, "near": 9.0, "far": 0.0, "ban": 0.0, "from": 0, "w": 0.0, "ans": ["parry", "dash"], "clip": ["twin"]}}
## the lines and the tower of 8.0 to 10.0: from afar, or when somebody hangs on a thread
const LINES := {"one": [0, 1.6, 4.0], "cross": [1, 1.4, 6.0], "floor": [1, 1.0, 7.0], "tower": [1, 1.4, 11.0], "chase": [2, 1.4, 9.0], "fan": [2, 1.0, 8.0], "comb": [2, 0.9, 12.0]}
const N := {"tell": [1.28, 1.0, 0.86], "rest": [1.30, 1.0, 0.84], "first": 1.4, "win": [0.25, 0.19, 0.15], "late": 0.05, "lock": 0.20, "walk": [6.0, 7.2, 8.4], "run": 11.5, "gap": 3.0, "turn": 0.28, "guard": [3, 2, 2], "link": [0.0, 0.30, 0.55],
	"wave_v": 13.0, "wave_far": 13.0, "wave_t": 0.30, "wave_h": 1.0, "out": 1.75, "far": 13.0, "hop": 0.26, "hop_v": 19.0, "met": 17.0, "met_last": 26.0, "back": 24.0, "slip": 9.0, "loss": 18.0, "string": 5}
class Shard:
	var k := "wave"; var p := Vector2.ZERO; var a := Vector2.ZERO; var d := 1.0; var t := 0.0; var far := 13.0; var hit := -1; var i := 0
var s; var w; var i := 0; var o: Dictionary = {}; var tell := 1.0; var time := 0.0; var struck := false; var late := -1.0; var shards: Array = []; var past: Array = []; var used := {}; var known := {}; var feet := true; var level := 0.0; var turn_t := 0.0; var hop := 0.0; var hop_d := 1.0; var from := Vector2.ZERO; var spot := 0.0; var linked := false; var met := 0; var ids := 0; var guards := 0; var guard_t := 9.0; var fast := 1.0
func setup(duel) -> void: s = duel; w = duel.w
func on() -> bool: return s.at < 2 and (not s.way.on or s.way.shade)
func fresh() -> void: o = {}; i = 0; shards.clear(); past.clear(); used.clear(); hop = 0.0; late = -1.0; linked = false; guards = 0; feet = true; level = s.place().start[1]; turn_t = 0.0
func stage() -> int: var v: float = s.him.hp / maxf(1.0, s.him.HP); return 0 if v > 0.67 else 1 if v > 0.34 else 2

# ------------------------------------------------------------------ what a stroke is, in time
func first() -> float: return tell
func at_(n: int) -> float: return tell + o.hits[n]
## a stroke hurts now (or has just, and may still be answered)
func live() -> bool: return late >= 0.0 or s.him.st == "swing" and i < o.hits.size() and s.him.t >= at_(i) and s.him.t <= at_(i) + o.live + 0.02
## s until something of his is there, for whoever stands where he stands. 9 = nothing. `ringed`: only what can be met
func next(pl, ringed := false) -> float:
	var best := 9.0; var h = s.him; if h.st == "swing" and i < o.hits.size() and not (ringed and o.has("red")) and h.k != "throw": best = maxf(-0.05, at_(i) - h.t)
	for q in shards: if not (ringed and q.k == "wave"): var u := _when(q, pl); if u < best: best = u
	return best
func wave_in(pl) -> float:
	var best := 9.0; for q in shards: if q.k == "wave": best = minf(best, _when(q, pl))
	return best
func _when(q: Shard, pl) -> float:
	var x: float = (pl.p.x - q.a.x) * q.d; if q.k == "wave": var t_: float = N.wave_t + (x - 0.7) / N.wave_v; return t_ - q.t if x > 0.0 and x < q.far and t_ > q.t - 0.05 else 9.0
	if x <= 0.0 or x > q.far or absf(pl.p.y - q.a.y) > 3.5: return 9.0
	var u: float = asin(clampf((x - 0.8) / q.far, 0, 1)) / PI * N.out; if q.t < u + 0.05: return u - q.t      # when its edge is there, not its middle
	u = N.out - asin(clampf((x + 0.8) / q.far, 0, 1)) / PI * N.out; return u - q.t if q.t < u + 0.05 else 9.0
## where the ring closes: on him, or on the half that flies
func ring_at(pl) -> Vector2:
	var best := 9.0; var p: Vector2 = s.him.p + Vector2(0, 0.35); if s.him.st == "swing" and i < o.hits.size() and h_ring(): best = at_(i) - s.him.t
	for q in shards: if q.k == "half": var u := _when(q, pl); if u < best: best = u; p = q.p
	return p
func h_ring() -> bool: return not o.has("red") and s.him.k != "throw"

# ------------------------------------------------------------------ he begins
func go(k: String, pl, quick := 1.0) -> void:
	var h = s.him; o = ATT[k]; i = 0; struck = false; late = -1.0; met = 0; hop = 0.0; tell = o.tell * N.tell[s.hard()] * quick * (N.first if not known.has(k) and k != "riposte" else 1.0); known[k] = true; h.k = k; h.st = "swing"; h.t = 0.0; h.combo = 0; h.v = Vector2.ZERO; from = h.p; spot = pl.p.x; s.plan.clear(); past.append(k); if past.size() > 6: past.pop_front()
	used[k] = time; h.face = signf(pl.p.x - h.p.x) if absf(pl.p.x - h.p.x) > 0.1 else h.face; w.emit("tell", {"p": h.p, "k": k, "for": tell, "red": o.has("red"), "n": o.hits.size()})
func _drawn(c: Array) -> String:
	var sum := 0.0; for q in c: sum += q[1]
	var x: float = s.rng.randf() * sum; for q in c: x -= q[1]; if x <= 0.0: return q[0]
	return c[-1][0] if c.size() else ""
## by where you are, how he stands, what he has just done. Never the same three times
func choose(pl) -> String:
	var h = s.him; var d := absf(pl.p.x - h.p.x); var up: bool = pl.p.y - h.p.y > 2.2; var g := stage() if s.at == 0 else 2; var c := []; var last: String = past[-1] if past.size() else ""; var twice: bool = past.size() > 1 and past[-2] == last
	if s.way.shade: c = ["snip", "lunge", "drop"].filter(func(k): return k != last and (d <= ATT[k].far or h.n > 2)); return _keep("rise" if up and d < 5.0 else "snip" if h.n == 0 else c[s.rng.randi() % c.size()])
	if s.at == 0 and h.n < 4: var k: String = ["snip", "lunge", "drop", "one"][h.n]; if k == "one" or d >= ATT[k].near and d <= ATT[k].far: return _keep(k)
	for k in ATT:
		var q: Dictionary = ATT[k]; if q.w <= 0.0 or g < q.from or d < q.near or d > q.far or q.has("above") != up or time - used.get(k, -99.0) < q.ban or k == last and twice: continue
		c.append([k, q.w * (0.25 if k == last else 1.0)])
	if up or d > 5.0 or pl.a != null: for k in LINES: var q: Array = LINES[k]; if g >= q[0] and time - used.get(k, -99.0) >= q[2] and not (k == last and twice) and not (k == "floor" and up): c.append([k, q[1] * (2.0 if pl.a != null else 1.0) * (0.25 if k == last else 1.0)])
	if s.pos >= 45.0 and d < 16.0 and time - used.get("rush", -99.0) > 15.0: c.append(["rush", 5.0])
	return _keep(_drawn(c))
func _keep(k: String) -> String:
	if k == "": return k
	past.append(k); used[k] = time; if past.size() > 6: past.pop_front()
	return k

# ------------------------------------------------------------------ every step. True: this was all of him
func tick(dt: float, pl) -> bool:
	time += dt; guard_t += dt; _shards(dt, pl); var h = s.him; if late >= 0.0: late -= dt; if late < 0.0: _hurts(pl)
	match h.st:
		"drift": h.t += dt; _walk(dt, pl)
		"swing": h.t += dt; _swing(dt, pl)
		"open":
			h.t += dt; h.left -= dt; _slide(dt); _stand(dt, 30.0); if h.left <= 0.0 and not s.f: _off_he_goes(pl)
		"broken": h.t += dt; h.left -= dt; _slide(dt); _stand(dt, 40.0)
		"tell": _stand(dt, 9.0); _turn(dt, pl); return false      # his lines: sim/duel.gd counts them
		_: return false
	return true
func _off_he_goes(pl) -> void:
	var h = s.him; h.st = "drift"; h.t = 0.0; h.combo = 0; h.until = 0.30 + s.M.idle[s.hard()] * (0.7 + 0.6 * s.rng.randf()); if absf(pl.p.x - h.p.x) < 4.2 and pl.p.y - h.p.y < 2.5: hop = N.hop; hop_d = signf(h.p.x - pl.p.x) if absf(h.p.x - pl.p.x) > 0.1 else -h.face; var P: Dictionary = s.place(); if h.p.x + hop_d * 5.0 < P.x0 + 1.0 or h.p.x + hop_d * 5.0 > P.x1 - 1.0: hop_d = -hop_d; w.emit("hop", {"p": h.p})
	else: hop = 0.0
	if hop > 0.0: w.emit("hop", {"p": h.p})
func _turn(dt: float, pl) -> void:
	var h = s.him; var x: float = pl.p.x - h.p.x; if absf(x) < 0.25: return
	if signf(x) == h.face: turn_t = N.turn; return
	turn_t -= dt; if turn_t <= 0.0: h.face = signf(x); turn_t = N.turn
func _slide(dt: float) -> void: var h = s.him; h.v.x *= exp(-5.0 * dt); h.p.x = _in(h.p.x + h.v.x * dt)
func _in(x: float) -> float: var P: Dictionary = s.place(); return clampf(x, P.x0 + 1.0, P.x1 - 1.0)
## the floor under him; where there is none he stands on a line of his own, as high as you last stood
func _ground(x: float) -> float:
	var y: float = w.floor_under(x, maxf(s.him.p.y - T.HY, level) + 1.2); if s.pl_ != null and s.pl_.ground: level = lerpf(level, s.pl_.p.y - T.HY, 0.05) if y < level - 5.0 else y
	return y if y > level - 5.0 else level
func _stand(dt: float, k: float) -> void:
	var h = s.him; var y := _ground(h.p.x) + T.HY; feet = absf(h.p.y - y) < 0.30; h.p.y = move_toward(h.p.y, y, k * dt) if h.p.y > y else lerpf(h.p.y, y, 1.0 - exp(-14.0 * dt)); if feet and h.p.y > y: h.p.y = maxf(y, h.p.y - 6.0 * dt)
func _walk(dt: float, pl) -> void:
	var h = s.him; if hop > 0.0: hop -= dt; h.p.x = _in(h.p.x + hop_d * N.hop_v * dt); h.v = Vector2(hop_d * N.hop_v, 0); h.p.y = _ground(h.p.x) + T.HY + 1.1 * sin(clampf(hop / N.hop, 0, 1) * PI); feet = false; h.face = signf(pl.p.x - h.p.x) if absf(pl.p.x - h.p.x) > 0.2 else h.face; return
	_turn(dt, pl); var x: float = pl.p.x - h.p.x; var d := absf(x); var goal := 0.0; if not s.quiet and not pl.dead and not s.way.still: goal = signf(x) * (N.run if d > 10.0 else N.walk[s.hard()]) if d > N.gap + 0.5 else -signf(x) * 4.0 if d < 1.7 else 0.0
	h.v.x = move_toward(h.v.x, goal, 60.0 * dt); h.v.y = 0.0; h.p.x = _in(h.p.x + h.v.x * dt); _stand(dt, 24.0)
	if s.quiet or pl.dead or s.way.still or h.t < h.until or s.knot_t >= 0.0 or s.ball_t >= 0.0 or s.f or not shards.is_empty(): return
	var k := choose(pl); if k == "": return
	h.n += 1; if ATT.has(k): past.pop_back(); go(k, pl)
	else: s.begin(k)

# ------------------------------------------------------------------ the strokes
func _swing(dt: float, pl) -> void:
	var h = s.him; var n: int = o.hits.size(); var due := at_(mini(i, n - 1)); var left: float = due - h.t; var k: String = h.k; feet = k not in ["drop", "rise"] or left > o.tell * 0.66
	if i < n and left > N.lock and k != "rise": h.face = signf(pl.p.x - h.p.x) if absf(pl.p.x - h.p.x) > 0.3 else h.face; spot = pl.p.x
	elif i < n and left > N.lock: spot = clampf(pl.p.x, h.p.x - 9.0 * dt, h.p.x + 9.0 * dt); h.p.x = _in(spot); h.face = signf(pl.p.x - h.p.x) if absf(pl.p.x - h.p.x) > 0.3 else h.face
	if k == "drop":
		var up: float = tell - 0.17; var y := _ground(h.p.x) + T.HY; if h.t < up: var u := clampf(h.t / 0.34, 0, 1); h.p.y = lerpf(from.y, y + 5.6, 1.0 - (1.0 - u) * (1.0 - u)); if h.t > 0.12: h.p.x = _in(lerpf(h.p.x, spot, 1.0 - exp(-11.0 * dt)))
		elif i < n: h.p.y = lerpf(y + 5.6, y, pow(clampf((h.t - up) / 0.17, 0, 1), 1.5)); h.v.y = -40.0
	elif k != "rise" or left > 0.0: _stand(dt, 24.0)
	if i < n and left <= 0.16 and left > 0.0 and o.step > 0.0: var gap := absf(pl.p.x - h.p.x); if gap > 2.1: h.v.x = h.face * o.step / 0.16; h.p.x = _in(h.p.x + minf(h.v.x * h.face * dt, gap - 2.0) * h.face)
	if i >= n: _done(pl); return
	if left > 0.0: return
	if not struck and h.t - dt < due: from = h.p; w.emit("stroke", {"p": h.p, "k": k, "i": i, "d": h.face, "reach": o.reach, "last": i == n - 1}); if k == "throw": _half(pl); i += 1; return
	var u := clampf((h.t - due) / maxf(0.01, o.live), 0, 1); if o.has("go"): h.p.x = _in(from.x + h.face * o.go * u)
	if o.has("climb"): h.p.y = from.y + o.climb * (1.0 - (1.0 - u) * (1.0 - u))
	if not struck and _reaches(pl): _touch(pl)
	if h.t > due + o.live and late < 0.0: i += 1; struck = false; if k == "drop": _waves()
func _reaches(pl) -> bool:
	var h = s.him; var d: Vector2 = pl.p - h.p; if d.y > o.up or d.y < -(o.down + (o.climb if o.has("climb") else 0.0)): return false
	return absf(d.x) <= o.reach if o.has("round") or o.has("red") or o.has("climb") or o.has("go") else d.x * h.face > -0.8 and d.x * h.face <= o.reach
## it is where you are: did you have an answer?
func _touch(pl) -> void:
	if pl.dead: return
	if pl.dash_t > 0.0: struck = true; _slipped(pl); return
	if not o.has("red") and s.par > 0.0: struck = true; _met(pl); return
	struck = true; if pl.safe <= 0.0 and not s.f: late = N.late
func answer(pl) -> bool:      # a hair too late is still in time
	if late < 0.0: return false
	if pl.dash_t > 0.0: late = -1.0; _slipped(pl); return true
	if s.par > 0.0 and not o.has("red"): late = -1.0; _met(pl); return true
	return false
func _hurts(pl) -> void:
	late = -1.0; if pl.hurt(s.him.p, "blade"): w.emit("cut_you", {"p": pl.p, "d": Vector2(s.him.face, 0.2), "k": s.him.k}); s.chain = 0; s.pos = maxf(0.0, s.pos - N.loss)      # whoever is hit gives him his balance back
func _slipped(pl) -> void:
	if pl.dash_n > 0.16: return
	s.weigh(N.slip); s.fill("slip"); pl.counter_t = 0.6; pl.dash_cd = minf(pl.dash_cd, 0.12); w.emit("slip", {"p": pl.p, "why": "blade"})
func _met(pl) -> void:
	var h = s.him; var last: bool = i >= o.hits.size() - 1; met += 1; s.par = 0.0; s.press_t = 9.0; pl.alone = 9.0; pl._end(); pl.hit_buf = 0.0; pl.parry_t = 0.20; pl.safe = maxf(pl.safe, 0.22); var side: float = signf(h.p.x - pl.p.x) if absf(h.p.x - pl.p.x) > 0.05 else pl.face; pl.face = side; pl.v.x = -side * (5.0 if not last else 7.0); pl.dash_ok = true
	s.weigh(N.met_last if last else N.met); s.fill("met"); h.hit_t = 0.10; w.emit("met", {"p": (pl.p + h.p) * 0.5 + Vector2(0, 0.35), "n": met, "last": last, "d": Vector2(-side, 0.15)})
	if last: pl.counter_t = 0.7
func _done(pl) -> void:
	var h = s.him; var g := stage(); if met == 0 and not linked and not s.quiet and h.k in ["snip", "lunge", "rise"] and (s.at == 1 or g > 0) and s.rng.randf() < N.link[s.hard()] and not pl.dead:      # no rest: another one follows, once
		var k := ""; for q in ["lunge", "snip", "drop"]: if q != h.k and absf(pl.p.x - h.p.x) >= ATT[q].near and absf(pl.p.x - h.p.x) <= ATT[q].far: k = q; break
		if k != "": go(k, pl, 0.85); linked = true; return
	linked = false; var r: float = o.rest * N.rest[s.hard()] + (0.5 if met > 0 and met >= o.hits.size() else 0.0); h.st = "open"; h.t = 0.0; h.left = r; h.combo = 0; h.v = Vector2.ZERO; w.emit("open", {"p": h.p, "for": r, "k": h.k})

# ------------------------------------------------------------------ what leaves his hand
func _waves() -> void: for d in [-1.0, 1.0]: var q := Shard.new(); q.a = Vector2(s.him.p.x, _ground(s.him.p.x)); q.p = q.a; q.d = d; q.far = N.wave_far; ids += 1; q.i = ids; shards.append(q)
func _half(pl) -> void: var h = s.him; var q := Shard.new(); q.k = "half"; q.a = h.p + Vector2(0, 0.15); q.p = q.a; q.d = h.face; q.far = clampf(absf(pl.p.x - h.p.x) + 3.0, 9.0, 21.0); ids += 1; q.i = ids; shards.append(q); w.emit("half", {"p": q.a, "i": q.i})
func _shards(dt: float, pl) -> void:
	for q in shards.duplicate():
		q.t += dt; if q.k == "wave":
			var x: float = maxf(0.0, q.t - N.wave_t) * N.wave_v; q.p = q.a + Vector2(q.d * x, 0); if x > q.far or w.floor_under(q.p.x, q.a.y + 0.6) < q.a.y - 0.8: shards.erase(q); continue
			if q.t > N.wave_t and q.hit < 0 and absf(pl.p.x - q.p.x) < 0.75 and pl.p.y - T.HY - q.a.y < N.wave_h and pl.p.y > q.a.y: q.hit = 1; if pl.dash_t <= 0.0 and not pl.dead: pl.hurt(q.p, "wave")
			continue
		var u: float = q.t / N.out; if u >= 1.0: shards.erase(q); w.emit("caught", {"p": s.him.p}); continue
		var was: Vector2 = q.p; q.p = q.a + Vector2(q.d * q.far * sin(u * PI), 0.0); var way := 0 if u < 0.5 else 1; if q.hit == way or pl.dead: continue
		if pl.dash_t > 0.0 and _when(q, pl) < 0.10: q.hit = way; s.weigh(4.0); continue      # out of its way in time, whichever way he went
		if absf(pl.p.x - q.p.x) > 0.85 + absf(q.p.x - was.x) or absf(pl.p.y - q.p.y) > 1.15: continue
		if s.par > 0.0: _sent_back(q, pl); continue
		q.hit = way; if pl.dash_t > 0.0: s.weigh(4.0)
		else: pl.hurt(q.p, "half")
func _sent_back(q: Shard, pl) -> void:
	shards.erase(q); s.par = 0.0; s.press_t = 9.0; pl._end(); pl.hit_buf = 0.0; pl.parry_t = 0.2; pl.safe = maxf(pl.safe, 0.3); var h = s.him; h.hit_t = 0.0; h.hit_d = Vector2(signf(h.p.x - pl.p.x), 0.1); h.v.x = h.hit_d.x * 9.0; if h.st == "open": h.left = maxf(h.left, 1.4)
	w.emit("sent_back", {"p": q.p, "to": h.p, "d": h.hit_d}); s.weigh(N.back); s.fill("met"); s.wound(20.0)

# ------------------------------------------------------------------ you strike him
## is his guard between you and him?
func guards_(dir: Vector2) -> bool: var h = s.him; return h.st in ["drift", "tell"] and dir.x * h.face <= 0.2
func guarded(pl, heavy: bool) -> void:
	var h = s.him; guards = guards + 1 if guard_t < 2.5 else 1; guard_t = 0.0; var side: float = signf(h.p.x - pl.p.x) if absf(h.p.x - pl.p.x) > 0.05 else pl.face; pl.v.x = -side * 5.0; h.v.x = side * 3.0; h.hit_t = 0.12; w.emit("guarded", {"p": pl.p + Vector2(side * 1.0, 0.5), "n": guards, "d": Vector2(side, 0.2), "heavy": heavy}); if guards < N.guard[s.hard()] or s.quiet: return
	guards = 0; s.plan.clear(); go("riposte", pl)
