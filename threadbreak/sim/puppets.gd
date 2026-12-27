extends RefCounted
# THE KING'S PUPPETS: small ones on strings, his soldiers. On the way they teach what he will do later, in the hall he lets them down in the middle of the fight. Render-free. Plan: docs/2026-12-27-puppets.md
#   sword   comes near, lifts its blade (red), rushes along the floor: HIT on the star, jump, or hit it first          the small brother of his sweep
#   drop    hangs over him, a red place that locks, falls, lies there                                                    the small brother of his hand
#   hang    hangs in a gap and swings, always the same way: it does nothing. The ring on its string carries him, a blow upwards takes him higher; when it is gone its ring stays for a while
#   shield  slow, and nothing light gets through from the front: from behind, from above, from the thread, or a heavy blow. Too heavy to be thrown up: it throws him
#   hand    a stagehand: he turns the drum of a lift (sim/stage.gd) and fights with nobody
# Two ways to end one: its STRING is cut with any blow and it falls down; its BODY takes two or three, and the last one makes it fly: into the next one, into a wall, into the king (that hurts him)
# WHO MAY STRIKE is decided in sim/director.gd, with the king and everything else that hurts: one of them at once (FIERCE: two), and none while a great blow of his is on its way
const T := preload("res://sim/tune.gd"); const HALF := Vector2(0.55, 0.95); const HANG := 5.6
const N := {"hp": 24.0, "walk": 3.6, "see": 15.0, "near": 5.0, "tell_cut": 0.72, "cut": 0.30, "cut_v": 23.0, "rest": 1.15, "met": 1.8, "tell_drop": 1.0, "lock": 0.6, "drop": 34.0, "lie": 1.7, "up": 6.0, "hurt": 0.38, "back": 7.0,
	"fly": 24.0, "fly_up": 5.0, "at_him": 32.0, "far": 30.0, "fly_t": 1.5, "come": 1.0, "beat": 0.45, "bank": 12.0, "lift": 12.5, "fall": 26.0, "long": 11.0, "wide": 0.30, "slow": 1.7, "ring": 3.2, "high": 4.2, "stays": 6.0, "slowly": 2.3, "turn": 0.45, "tell_bash": 0.95, "bash": 0.24, "bash_v": 12.0, "open": 1.7, "dmg": 28.0, "stg": 30.0}
const LIFE := {"sword": 24.0, "drop": 24.0, "hang": 20.0, "shield": 40.0, "hand": 10.0}; const ZONE := {"cut": 8.0, "bash": 3.6}
const TELL := [1.35, 1.0, 0.80]; const REST := [1.5, 1.0, 0.75]      # CALM, FAIR, FIERCE
## where they wait on the way: [x from, x to, floor, who]. Each place asks for one thing more than the one before. The fourth of a place comes only when it is FIERCE, the last one stays away when it is CALM
const WAY := [[-540.0, -522.6, -36.0, [["sword", -527.0]]], [-463.4, -446.6, -36.0, [["drop", -452.0]]], [-401.4, -382.6, -38.6, [["sword", -391.0], ["sword", -386.0]]],
	[-330.0, -298.5, -39.5, [["hang", -312.5, 4.6]]], [-297.0, -241.0, -44.0, [["sword", -270.0], ["sword", -262.0], ["drop", -256.0], ["sword", -248.0]]], [-43.0, 6.0, -60.0, [["sword", -22.0], ["sword", -14.0], ["drop", -10.0]]]]
## and behind the stage (from the iron gate on, sim/stage.gd): each of the new ones alone first
const BEHIND := [[44.0, 65.4, 4.0, [["sword", 58.0]]], [66.0, 86.0, 0.0, [["hang", 76.0, 8.6]]], [234.0, 257.0, 4.0, [["shield", 246.0]]], [258.0, 263.0, 4.0, [["hand", 259.4]]]]
const FIRST := [134.0, 160.0, 4.0, [["sword", 145.0], ["drop", 153.0]]]      # only for who goes straight to the king and has never met one
class Puppet:
	var kind := "sword"; var p := Vector2.ZERO; var pp := Vector2.ZERO; var v := Vector2.ZERO; var st := "wait"; var t := 0.0; var hp := 1.0; var face := -1.0; var y := 0.0; var x0 := 0.0; var x1 := 0.0; var tx := 0.0; var lock := false; var g = null; var hurt_t := 0.0; var hits := {}; var to = null; var id := 0; var done := false; var ring = null; var turn_t := 0.0      # ring: on its string, to be caught. y: the floor under it; g: its place on the way
	func rect() -> Rect2: return Rect2(p - HALF, HALF * 2)
	func rope() -> Rect2: return Rect2(p.x - 0.3, p.y + HALF.y + 0.25, 0.6, 2.6)
	func up() -> bool: return st not in ["fly", "gone", "limp"]      # it still is one of them
var w; var list: Array = []; var groups: Array = []; var beat := 0.0; var count := 0; var felled := 0; var row := 0; var row_t := 0.0; var on := true; var blocked := false; var left := []      # blocked: the last blow met a shield; left: rings of those who are gone [ring, s]
func build(first := false) -> void:
	while w.anchors.filter(func(q): return q.kind == "relay").size() < 3: var a = w.anchor(0, 0); a.kind = "relay"; a.on = false      # made ahead: the picture is built once
	groups.clear(); list.clear(); for q in WAY + (_behind(first) if w.stage and w.stage.on else [FIRST] if first else []): groups.append({"q": q, "awake": false, "done": false})
func _behind(first: bool) -> Array:
	var out := []; for q in BEHIND: out.append([q[0] + w.Stage.X0, q[1] + w.Stage.X0, q[2], q[3].map(func(z): return [z[0], z[1] + w.Stage.X0] + z.slice(2))])
	if first: var d: float = w.Stage.SHIFT; out.append([FIRST[0] + d, FIRST[1] + d, FIRST[2], FIRST[3].map(func(z): return [z[0], z[1] + d])])
	return out
func clear() -> void:
	for q in list: w.director.done(q)
	for q in w.anchors: if q.kind == "relay": q.on = false
	list.clear(); left.clear(); beat = 0.0; row = 0
func _ring() -> Object:
	for q in w.anchors: if q.kind == "relay" and not q.on and not left.any(func(z): return z[0] == q): return q
	var a = w.anchor(0, 0); a.kind = "relay"; a.on = false; return a
## he starts again from x: everybody who waits beyond it is there again
func again(x: float) -> void:
	clear(); for g in groups: if g.q[1] > x: g.awake = false; g.done = false
const STRIKES := ["tell", "cut", "fall", "bash"]
func alive() -> Array: return list.filter(func(q): return q.up())
func busy() -> bool: return list.any(func(q): return q.st in STRIKES)
func put(kind: String, x: float, y: float, x0: float, x1: float, high := 0.0) -> Puppet:
	var q := Puppet.new(); q.kind = kind; q.y = y; q.x0 = x0; q.x1 = x1; q.hp = LIFE[kind]; q.id = count; count += 1; q.p = Vector2(x, y + HALF.y + (HANG if kind == "drop" else 0.0) + high); q.pp = q.p; q.st = "come" if high > 0 else "wait"; q.t = 0.0; list.append(q)
	if kind == "hang": q.st = "hang"; q.x0 = x; q.p.y = y + (high if high > 0 else float(N.high)); q.pp = q.p; q.ring = _ring(); q.ring.run += 1; q.ring.cool = 0.0; _hang(q, 0.0)
	elif kind == "hand": q.st = "work"
	return q
func targets() -> Array:
	var out := []
	for q in list:
		if not q.up() or q.st == "come" or q.st == "cut": continue      # what rushes at him can be met, not cut
		if w.me and w.me.p.y > q.p.y + 0.9: out.append({"r": q.rope(), "what": q, "foe": true, "part": "rope", "v": q.v})      # who is over it reaches its string
		out.append({"r": q.rect(), "what": q, "foe": true, "part": "body", "v": q.v})
	return out
func struck(q: Puppet, o: Dictionary, dir: Vector2, at: Vector2, part: String) -> void:
	if not q.up(): return
	blocked = q.kind == "shield" and part == "body" and q.st in ["wait", "tell", "bash"] and dir.x * q.face < 0.1 and dir.y > -0.7 and o.id not in ["orbit", "cyclone", "grapple", "bounce"]
	if blocked:
		if o.heavy: q.st = "open"; q.t = 0.0; q.v = Vector2(-q.face * 5.0, 0); blocked = false; w.emit("pup_open", {"p": at, "d": dir})
		else: w.emit("pup_block", {"p": at, "d": dir})
		return
	if o.id == "rise" and q.kind in ["sword", "hand"] and part == "body" and q.hp > o.dmg: q.hp -= o.dmg; q.hurt_t = 0.18; q.st = "air"; q.t = 0.0; q.v = Vector2(dir.x * 2.0, N.lift); w.emit("pup_hit", {"p": at, "d": dir, "dmg": o.dmg, "heavy": false, "why": o.id, "stop": o.stop, "last": true}); return
	if part == "rope": _fell(q, "string", at); q.st = "limp"; q.v = Vector2(dir.x * 3.0, 0); return
	q.hp -= o.dmg; q.hurt_t = 0.18; w.emit("pup_hit", {"p": at, "d": dir, "dmg": o.dmg, "heavy": o.heavy, "why": o.id, "stop": o.stop, "last": q.hp <= 0 or o.heavy})
	if q.kind == "hang" and q.hp > 0 and not o.heavy: q.turn_t = 0.3; return
	if q.hp > 0 and q.st == "air" and not o.heavy: q.v = Vector2(dir.x * 2.0, 7.0); return      # it stays up there with him
	if q.hp > 0 and not (o.heavy and q.kind != "shield"): q.st = "hurt"; q.t = 0.0; q.v = Vector2(signf(dir.x if absf(dir.x) > 0.2 else q.p.x - w.me.p.x) * N.back, 0); return
	_throw(q, dir, at)
func _throw(q: Puppet, dir: Vector2, at: Vector2) -> void:
	_fell(q, "blow", at); q.st = "fly"; q.t = 0.0; var side := signf(dir.x) if absf(dir.x) > 0.2 else signf(q.p.x - w.me.p.x + 0.01); q.v = Vector2(side * N.fly, N.fly_up); q.to = null
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled"): return
	var best := float(N.far); for l in b.alive(): if l.out: var d: float = l.p.distance_to(q.p) - 6.0 * float((l.p.x - q.p.x) * side > 0); if d < best: best = d; q.to = l
func _fell(q: Puppet, why: String, at: Vector2) -> void:
	w.director.done(q); if q.ring: left.append([q.ring, float(N.stays)]); q.ring.v = Vector2.ZERO; q.ring = null; w.emit("ring_stays", {"p": q.p})
	q.st = "gone"; felled += 1; row = row + 1 if row_t > 0 else 1; row_t = 2.5; q.t = 0.0; q.to = null; if w.me: w.me.save_up(N.bank, "puppet")
	w.emit("pup_down", {"p": q.p, "at": at, "why": why, "row": row}); var g = q.g; if g == null or list.any(func(z): return z.g == g and z.up()): return
	g.done = true; var more: bool = w.me and w.me.hearts < w.me.most and not w.me.dead; if more: w.me.hearts += 1
	w.emit("cleared", {"p": q.p, "heart": more})
## its blade met his: it stands there, open
func met(at: Vector2) -> void:
	for q in list: if q.st in ["cut", "bash"] and q.p.distance_to(at) < 0.6: q.st = "rest"; q.t = -(float(N.met) - rest_of()); q.v = Vector2(-q.v.x * 0.35, 0); return
func tell_of(q: Puppet) -> float: return float({"sword": N.tell_cut, "drop": N.tell_drop, "shield": N.tell_bash}.get(q.kind, 1.0)) * TELL[w.ease]
func rest_of() -> float: return float(N.rest) * REST[w.ease]
## may this one strike now? The answer comes from the director, who also has the king and the iron in his list
func _may(q: Puppet) -> bool:
	if beat > 0 or w.me.dead or w.me.lift_t > 0 or w.me.safe > 0.5: return false
	var b = w.foe; if b and b.on and b.st in ["roar", "phase", "head"] or not w.director.seen(q.p): return false
	if list.reduce(func(s, z): return s + int(z.st in STRIKES), 0) >= (2 if w.ease == 2 else 1): return false
	var z := Rect2(q.p.x - 0.8, q.y, 1.6, HANG) if q.kind == "drop" else Rect2(q.p.x if q.face > 0 else q.p.x - ZONE["cut" if q.kind == "sword" else "bash"], q.y, ZONE["cut" if q.kind == "sword" else "bash"], 1.7)
	return w.director.ask(q, {"sword": "cut", "drop": "fall", "shield": "bash"}[q.kind], z)
func _hang(q: Puppet, dt: float) -> void:
	q.turn_t = maxf(0, q.turn_t - dt); var c := Vector2(q.x0, q.y + float(N.high) + float(N.long)); var a: float = N.wide * sin(q.t * N.slow); var to := c + Vector2(sin(a), -cos(a)) * N.long; q.v = (to - q.p) / dt if dt > 0 else Vector2.ZERO; q.p = to
	q.ring.p = q.p + Vector2(0, N.ring); q.ring.v = q.v; q.ring.on = true
func tick(dt: float) -> void:
	if not on or w.me == null: return
	var pl = w.me; beat = maxf(0, beat - dt); row_t = maxf(0, row_t - dt)
	for g in groups:
		if g.awake or g.done or pl.p.x < g.q[0] - 14.0 or pl.p.x > g.q[1] + 4 or absf(pl.p.y - g.q[2]) > 16: continue
		g.awake = true; var who: Array = g.q[3]; var n: int = who.size(); if n > 1: n = mini(n, 3) + (int(n > 3) if w.ease == 2 else -1 if w.ease == 0 and n > 1 else 0)
		for i in n: var z := put(who[i][0], who[i][1], g.q[2], g.q[0] + 0.7, g.q[1] - 0.7, who[i][2] if who[i].size() > 2 else 0.0); z.g = g; if z.kind == "hand" and w.stage: for l in w.stage.lifts: if absf(l.drum.get_center().x - z.p.x) < 4: l.hand = z
	for i in range(left.size() - 1, -1, -1):
		left[i][1] -= dt; if left[i][1] <= 0 and pl.a != left[i][0]: left[i][0].on = false; w.emit("string_gone", {"p": left[i][0].p}); left.remove_at(i)
	for q in list:
		_one(q, dt, pl); if q.st not in STRIKES and w.director.has(q): w.director.done(q)
	list = list.filter(func(q): return not q.done)
func _one(q: Puppet, dt: float, pl) -> void:
	q.pp = q.p; q.t += dt; q.hurt_t = maxf(0, q.hurt_t - dt); var lo: float = q.y + HALF.y; var dx: float = pl.p.x - q.p.x; var near: bool = absf(dx) < N.see and absf(pl.p.y - q.y) < 12.0 and not pl.dead
	if q.up() and _crushed(q): return
	match q.st:
		"come":
			var top: float = lo + (HANG if q.kind == "drop" else 0.0); q.p.y = maxf(top, q.p.y - 24.0 * dt); if q.p.y <= top + 0.01 and q.t > 0.3: q.st = "wait"; q.t = 0.0; w.emit("pup_land", {"p": Vector2(q.p.x, top - HALF.y)})
		"wait":
			q.v = Vector2.ZERO; if not near: return
			if q.kind != "shield": q.face = signf(dx) if absf(dx) > 0.1 else q.face
			if q.kind == "shield":      # slow, and slow to turn
				var s := signf(dx) if absf(dx) > 0.1 else q.face; q.turn_t = q.turn_t + dt if s != q.face else 0.0; if q.turn_t > N.turn: q.face = s; q.turn_t = 0.0
				q.v.x = clampf((dx - signf(dx) * 2.0) * 3.0, -N.slowly, N.slowly); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if absf(dx) < 3.0 and s == q.face and absf(pl.p.y - q.p.y) < 1.8 and q.t > 0.6 and _may(q): _tell(q)
			elif q.kind == "sword":
				var want := dx - signf(dx) * 3.6; for z in list: if z != q and z.up() and z.kind == "sword" and absf(z.p.x - q.p.x) < 1.6: want = signf(q.p.x - z.p.x + 0.01 * (q.id - z.id)) * 2.0
				q.v.x = clampf(want * 3.0, -N.walk, N.walk); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1)
				if absf(dx) < N.near and absf(pl.p.y - q.p.y) < 2.6 and q.t > 0.35 and _may(q): _tell(q)
			else:
				q.v.x = clampf(dx * 2.5, -N.walk * 1.7, N.walk * 1.7); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if absf(dx) < 1.4 and pl.p.y < q.p.y and q.t > 0.5 and _may(q): _tell(q)
		"tell":
			q.v = Vector2.ZERO; var need := tell_of(q)
			if q.kind == "drop":
				if q.t < need * N.lock: q.tx = clampf(pl.p.x + pl.v.x * 0.08, q.x0, q.x1); q.p.x = move_toward(q.p.x, q.tx, 14.0 * dt)
				elif not q.lock: q.lock = true; w.emit("pup_lock", {"p": Vector2(q.p.x, q.y)})
			elif q.kind == "sword" and q.t < need * 0.7: q.face = signf(dx) if absf(dx) > 0.1 else q.face
			if q.t < need: return
			q.t = 0.0; q.st = {"sword": "cut", "drop": "fall", "shield": "bash"}[q.kind]; q.v = Vector2(q.face * (N.cut_v if q.kind == "sword" else N.bash_v), 0) if q.kind != "drop" else Vector2(0, -N.drop); w.emit("pup_go", {"p": q.p, "k": q.kind, "d": q.face})
		"hang": _hang(q, dt)
		"work": q.face = 1.0
		"air":
			q.v.y -= N.fall * dt; q.p += q.v * dt; q.p.x = clampf(q.p.x, q.x0, q.x1); if q.p.y <= lo: q.p.y = lo; q.st = "hurt" if q.kind != "hand" else "work"; q.t = 0.0; q.v = Vector2.ZERO
		"bash":
			q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if not w.trap.is_empty() and absf(w.trap.x - q.p.x) < 0.8 and absf(w.trap.y - q.y) < 1.2: w.emit("trip", {"p": Vector2(w.trap.x, w.trap.y), "d": Vector2(q.face, 0)}); w.trap = {}; _throw(q, Vector2(q.face, 0), q.p); return
			if Rect2(q.p.x + (0.0 if q.face > 0 else -1.0), q.p.y - 0.7, 1.0, 1.4).intersects(pl.body()): pl.hurt(q.p, "puppet"); if q.st != "bash": return
			if q.t > N.bash: q.st = "rest"; q.t = 0.0; q.v = Vector2.ZERO; beat = N.beat * REST[w.ease]
		"open": q.v.x = move_toward(q.v.x, 0, 14 * dt); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if q.t > N.open: q.st = "wait"; q.t = 0.0
		"cut":
			q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); var hit := Rect2(q.p.x + (0.0 if q.face > 0 else -1.15), q.p.y - 0.55, 1.15, 0.9)      # the blade in front of it
			if not w.trap.is_empty() and absf(w.trap.x - q.p.x) < 0.7 and w.trap.y < q.p.y + HALF.y and w.trap.y > q.y - 0.5: w.emit("trip", {"p": Vector2(w.trap.x, w.trap.y), "d": Vector2(q.face, 0)}); w.trap = {}; _throw(q, Vector2(q.face, 0), q.p); return
			if hit.intersects(pl.body()): pl.hurt(q.p, "puppet"); if q.st != "cut": return
			if q.t > N.cut: q.st = "rest"; q.t = 0.0; q.v = Vector2.ZERO; beat = N.beat * REST[w.ease]
		"fall":
			q.p.y = maxf(lo, q.p.y - N.drop * dt); if q.rect().grow(-0.05).intersects(pl.body()): pl.hurt(q.p, "drop")
			if q.p.y <= lo + 0.01: q.st = "lie"; q.t = 0.0; q.v = Vector2.ZERO; beat = N.beat * REST[w.ease]; w.emit("pup_land", {"p": Vector2(q.p.x, q.y), "hard": true})      # + 0.01: a Vector2 holds less than the numbers here, it never was quite the same
		"lie": if q.t > float(N.lie) * REST[w.ease]: q.st = "lift"; q.t = 0.0
		"lift": q.v = Vector2(0, N.up); q.p.y += N.up * dt; if q.p.y >= lo + HANG - 0.01: q.st = "wait"; q.t = 0.0; q.lock = false
		"rest": q.v.x = move_toward(q.v.x, 0, 30 * dt); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if q.t > rest_of(): q.st = "wait"; q.t = 0.0
		"hurt":
			q.v.x = move_toward(q.v.x, 0, 18 * dt); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1) if q.kind != "hand" else q.p.x; if q.kind == "drop" and q.p.y > lo: q.p.y = maxf(lo, q.p.y - 9.0 * dt)
			if q.t > N.hurt: q.lock = false; q.t = 0.0; q.st = "wait" if q.kind in ["sword", "shield"] else "work" if q.kind == "hand" else "lie" if q.p.y <= lo + 0.1 else "lift"
		"fly":
			if q.to != null and (q.to.cut or not q.to.out): q.to = null
			if q.to: q.v = (q.to.p - q.p).normalized() * N.at_him
			else: q.v.y -= T.GRAV * 0.8 * dt
			q.p += q.v * dt; if q.to and q.to.rect().grow(0.5).has_point(q.p): w.emit("bowl", {"p": q.p, "d": q.v.normalized(), "row": row, "k": q.kind}); w.foe.bowled(q.to, q.p, q.v.normalized()); q.done = true; return
			for z in list: if z != q and z.up() and z.st != "come" and not q.hits.has(z) and z.rect().grow(0.5).has_point(q.p): q.hits[z] = true; w.emit("bowl", {"p": z.p, "d": q.v.normalized(), "row": row + 1, "small": true}); _throw(z, q.v.normalized(), z.p)
			if q.to == null and (w.solid_at(q.p + Vector2(signf(q.v.x) * 0.4, -0.5)) or q.t > N.fly_t): w.emit("pup_break", {"k": q.kind, "p": q.p, "v": q.v}); q.done = true
		"limp":
			q.v.y -= T.GRAV * dt; q.p += q.v * dt; if q.p.y <= lo + 0.01 or q.t > 1.5: q.p.y = maxf(q.p.y, lo); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": q.v * Vector2(1, -0.3)}); q.done = true
func _tell(q: Puppet) -> void: q.st = "tell"; q.t = 0.0; q.lock = false; q.tx = w.me.p.x; w.emit("pup_tell", {"p": q.p, "k": q.kind})
## iron and the king do not look who stands there
func _crushed(q: Puppet) -> bool:
	if w.j: for z in w.j.presses: if z.st in ["down", "hold"] and Rect2(z.x0, z.y + w.j.PRESS.tall * (1 - z.k), z.x1 - z.x0, w.j.PRESS.tall).intersects(q.rect()): _fell(q, "press", q.p); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": Vector2.ZERO}); q.done = true; q.st = "gone"; return true
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled") or q.st == "come" or b.st not in ["slam", "sweep", "chomp", "swing", "clap"]: return false
	if b.cur.v.length() > 9.0 and b.cur.rect().intersects(q.rect()): _fell(q, "king", q.p); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": b.cur.v * 0.6}); q.done = true; q.st = "gone"; return true
	return false
## the king loses a rope: everybody he holds falls
func drop_all() -> void:
	for q in alive():
		if q.ring: q.ring.on = false; q.ring = null
		w.director.done(q); q.st = "limp"; q.t = 0.0; q.v = Vector2.ZERO
## what a blade can meet: [s until it is there, where] (the gold star)
func coming(pl) -> Array:
	for q in list: if q.st == "cut" or q.st == "tell" and q.kind == "sword" and q.t > tell_of(q) - 0.16: var d: float = pl.p.x - q.p.x; if d * q.face > 0 and absf(pl.p.y - q.p.y) < 1.6: return [maxf(0.0, (absf(d) - 1.15 - T.HX) / N.cut_v) + (maxf(0.0, tell_of(q) - q.t) if q.st == "tell" else 0.0), q.p + Vector2(q.face * 1.2, 0.2)]
	return [INF, Vector2.ZERO]
