extends RefCounted
# THE KING'S PUPPETS: small ones on strings, his soldiers. On the way they teach what he will do later, in the hall he lets them down in the middle of the fight. Render-free. Plan: docs/2026-12-27-puppets.md
#   sword   comes near, lifts its blade (red), rushes along the floor: HIT on the star, jump, or hit it first          the small brother of his sweep
#   drop    hangs over him, a red place that locks, falls, lies there                                                    the small brother of his hand
#   hang    hangs in a gap and swings, always the same way: it does nothing. The ring on its string carries him, a blow upwards takes him higher; when it is gone its ring stays for a while
#   shield  slow, and nothing light gets through from the front: from behind, from above, from the thread, or a heavy blow. Too heavy to be thrown up: it throws him
#   hand    a stagehand: he turns the drum of a lift (sim/stage.gd) and fights with nobody
# Two ways to end one: its STRING is cut with any blow and it falls down; its BODY takes two or three, and the last one makes it fly: into the next one, into a wall, into the king (that hurts him)
# WHO MAY STRIKE is decided in sim/director.gd, with the king and everything else that hurts: one of them at once (FIERCE: two), and none while a great blow of his is on its way
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const HALF := Vector2(0.55, 0.95); const HANG := 5.6
const N := {"hp": 24.0, "walk": 3.6, "run": 8.5, "see": 15.0, "near": 5.0, "tell_cut": 0.72, "cut": 0.30, "cut_v": 23.0, "rest": 1.15, "met": 1.8, "tell_drop": 1.0, "lock": 0.6, "drop": 34.0, "lie": 1.7, "up": 6.0, "hurt": 0.38, "back": 7.0,
	"fly": 24.0, "fly_up": 5.0, "at_him": 32.0, "far": 30.0, "fly_t": 1.5, "come": 1.0, "beat": 0.45, "bank": 12.0, "lift": 12.5, "fall": 26.0, "long": 11.0, "wide": 0.30, "slow": 1.7, "ring": 3.2, "high": 4.2, "stays": 6.0, "slowly": 2.3, "turn": 0.45, "tell_bash": 0.95, "bash": 0.24, "bash_v": 12.0, "open": 1.7, "dmg": 28.0, "stg": 30.0, "ripe": 2.4, "ripe_life": 0.5, "wild": 3.0, "acro_high": 6.6, "acro_wide": 0.36, "acro_every": 2.6, "tell_club": 0.8, "club_v": 15.0}
const LIFE := {"sword": 24.0, "drop": 24.0, "hang": 20.0, "shield": 40.0, "hand": 10.0, "jaw": 999.0, "point": 999.0, "acro": 10.0, "disc": 99.0}; const LIVES := 1.7      # 4.0: there is more one can do to them, so they last longer
## what a thrown one takes when he meets something: a wall, one of his own, the floor. shock: who falls hard shakes those beside him
const HIT := {"wall": 12.0, "each": 12.0, "land": 8.0, "shock": 1.9, "rope": 3.4}; const DOWN := 0.95; const ZONE := {"cut": 8.0, "bash": 3.6}
const TELL := [1.35, 1.0, 0.80]; const REST := [1.5, 1.0, 0.75]      # CALM, FAIR, FIERCE
## where they wait on the way: [x from, x to, floor, who]. Each place asks for one thing more than the one before. The fifth of a place comes only when it is FIERCE, the last one stays away when it is CALM
const WAY := [[-540.0, -522.6, -36.0, [["sword", -527.0]]], [-463.4, -446.6, -36.0, [["drop", -452.0]]], [-401.4, -382.6, -38.6, [["sword", -391.0], ["acro", -388.0], ["sword", -396.5]]],
	[-330.0, -298.5, -39.5, [["hang", -312.5, 4.6]]], [-297.0, -241.0, -44.0, [["sword", -270.0], ["acro", -262.0], ["sword", -276.0], ["drop", -256.0], ["shield", -250.0]]], [-43.0, 6.0, -60.0, [["sword", -22.0], ["shield", -14.0], ["acro", -15.0], ["sword", -5.0]]]]
## and behind the stage (from the iron gate on, sim/stage.gd): each of the new ones alone first
const BEHIND := [[44.0, 65.4, 4.0, [["sword", 58.0], ["sword", 62.5], ["acro", 55.0]]], [66.0, 86.0, 0.0, [["hang", 76.0, 8.6]]], [234.0, 257.0, 4.0, [["shield", 246.0], ["sword", 251.0]]], [258.0, 263.0, 4.0, [["hand", 259.4]]]]
const FIRST := [134.0, 160.0, 4.0, [["sword", 145.0], ["drop", 153.0]]]      # only for who goes straight to the king and has never met one
class Puppet:
	var pose := ""; var stare := 0.0;      # 16.0: how he goes through the air: rise, spin, flat
	var ripe := 0.0; var bare := false; var soft := false; var wild := 0.0; var nerve := 0; var ring_a = null; var club := 0.0; var deck = null      # deck: the ship he stands on; 14.0: s he still hangs limp in his strings; his shield is gone; the ring he was strung up on; s since he threw
	var half := HALF; var bal := 0.0; var knots := 0; var quick := false      # the strong ones (sim/strong.gd)
	var kind := "sword"; var p := Vector2.ZERO; var pp := Vector2.ZERO; var v := Vector2.ZERO; var st := "wait"; var t := 0.0; var hp := 1.0; var face := -1.0; var y := 0.0; var x0 := 0.0; var x1 := 0.0; var tx := 0.0; var lock := false; var g = null; var hurt_t := 0.0; var hits := {}; var to = null; var id := 0; var done := false; var ring = null; var z := 0.0; var struck_t := 9.0; var jug := 0; var how := ""; var thrown := 0.0; var hurls := 0; var grabs := 0; var pull_a := Vector2.ZERO; var pull_b := Vector2.ZERO; var act := ""; var act_t := 9.0; var spin := 0.0; var turn_t := 0.0      # ring: on its string, to be caught. y: the floor under it; g: its place on the way
	func rect() -> Rect2: return Rect2(p - half, half * 2)
	func rope() -> Rect2: return Rect2(p.x - 0.3, p.y + half.y + 0.25, 0.6, 2.6)
	func up() -> bool: return st not in ["fly", "gone", "limp", "mate", "strung"] and kind != "disc"      # it still is one of them
var w; var list: Array = []; var groups: Array = []; var beat := 0.0; var count := 0; var felled := 0; var row := 0; var row_t := 0.0; var on := true; var clubs := []; var blocked := false; var left := []      # blocked: the last blow met a shield; left: rings of those who are gone [ring, s]
## 14.0: a ring over every place where one fights [x, m over the floor]
const OVER := [[-531.5, -36.0, 8.6], [-455.0, -36.0, 8.6], [-392.0, -38.6, 8.8], [-286.0, -44.0, 8.8], [-277.0, -44.0, 9.6], [-267.0, -44.0, 9.2], [-257.0, -44.0, 9.6], [-248.5, -44.0, 8.8], [-31.0, -60.0, 8.6], [-20.0, -60.0, 9.2], [-8.0, -60.0, 8.8], [171.0, 4.0, 8.6], [181.0, 4.0, 8.8], [446.5, 4.0, 8.8], [456.0, 4.0, 9.6], [465.5, 4.0, 8.8]]
func rings() -> void: for q in OVER: w.anchor(-424.0 if w.props and q[0] == -455.0 else q[0], q[1] + q[2])
func build(first := false) -> void:
	while w.anchors.filter(func(q): return q.kind == "relay").size() < 3: var a = w.anchor(0, 0); a.kind = "relay"; a.on = false      # made ahead: the picture is built once
	groups.clear(); list.clear(); for q in (w.props.WHO if w.props else WAY) + (_behind(first) if w.stage and w.stage.on else [FIRST] if first else []): groups.append({"q": q, "awake": false, "done": false})
func _behind(first: bool) -> Array:
	var out := []; for q in BEHIND: out.append([q[0] + w.Stage.X0, q[1] + w.Stage.X0, q[2], q[3].map(func(z): return [z[0], z[1] + w.Stage.X0] + z.slice(2))])
	if first: var d: float = w.Stage.SHIFT; out.append([FIRST[0] + d, FIRST[1] + d, FIRST[2], FIRST[3].map(func(z): return [z[0], z[1] + d])])
	return out
func clear() -> void:
	for q in list: w.director.done(q)
	for q in w.anchors: if q.kind == "relay": q.on = false
	list.clear(); left.clear(); clubs.clear(); beat = 0.0; row = 0
func _ring() -> Object:
	for q in w.anchors: if q.kind == "relay" and not q.on and not left.any(func(z): return z[0] == q): return q
	var a = w.anchor(0, 0); a.kind = "relay"; a.on = false; return a
## he starts again from x: everybody who waits beyond it is there again
func again(x: float) -> void:
	clear()
	for g in groups:
		if w.stays.fallen(g.q[0], g.q[1]): g.awake = true; g.done = true
		elif g.q[1] > x: g.awake = false; g.done = false
		if w.has("hold") and w.strong: for k in w.strong.PLACE.size(): if w.strong.seen[k] and g.q[1] > w.strong.PLACE[k].x0 and g.q[0] < w.strong.PLACE[k].x1: g.awake = true; g.done = true
const LANE := -380.6      # where the lane begins (sim/props.gd WHO)
const STRIKES := ["tell", "cut", "fall", "bash"]
func alive() -> Array: return list.filter(func(q): return q.up() and q.knots == 0)      # the small ones
func busy() -> bool: return list.any(func(q): return q.st in STRIKES)
func life(kind: String) -> float: return LIFE[kind] * (LIVES if w.has("weave") and kind in ["sword", "drop", "shield"] else 1.0)
func put(kind: String, x: float, y: float, x0: float, x1: float, high := 0.0) -> Puppet:
	var q := Puppet.new(); q.kind = kind; q.y = y; q.x0 = x0; q.x1 = x1; q.hp = life(kind); q.id = count; count += 1; q.p = Vector2(x, y + HALF.y + (HANG if kind == "drop" else 0.0) + high); q.pp = q.p; q.st = "come" if high > 0 else "wait"; q.t = 0.0; list.append(q)
	if kind == "acro" and high <= 0: high = N.acro_high
	if kind in ["hang", "acro"]: q.st = "hang"; q.tx = high if kind == "acro" else float(N.high); q.x0 = x; q.p.y = y + (high if high > 0 else float(N.high)); q.pp = q.p; q.ring = _ring(); q.ring.run += 1; q.ring.cool = 0.0; _hang(q, 0.0)
	elif kind == "hand": q.st = "work"
	return q
func targets() -> Array:
	var out := []
	for q in list:
		if q.st == "strung" and q.t > 0.2: out.append({"r": q.rect(), "what": q, "foe": true, "part": "body", "v": q.v}); continue
		if not q.up() or q.st in ["come", "cut", "snared"]: continue
		if q.knots > 0: if q.st not in ["flip", "hurl"]: out.append({"r": q.rect(), "what": q, "foe": true, "part": "body", "v": q.v})
		if q.knots > 0: continue      # what rushes at him can be met, not cut
		if w.me and w.me.p.y > q.p.y + 0.9 and q.st not in SLACK: out.append({"r": q.rope(), "what": q, "foe": true, "part": "rope", "v": q.v})      # who is over it reaches its string
		out.append({"r": q.rect(), "what": q, "foe": true, "part": "body", "v": q.v})
	return out
const SLACK := ["air", "hurl", "down", "pulled"]      # who is thrown about has no string to cut
func struck(q: Puppet, o: Dictionary, dir: Vector2, at: Vector2, part: String) -> void:
	if q.st == "strung": w.me.wv.rope.pushed(q, o, dir, at); return
	if not q.up() or q.st == "snared": return
	if q.knots > 0: w.strong.struck(q, o, dir, at, part); return
	q.struck_t = 0.0; var react: String = o.get("react", "")
	blocked = q.kind == "shield" and part == "body" and q.st in ["wait", "tell", "bash"] and dir.x * q.face < 0.1 and dir.y > -0.7 and o.id not in ["orbit", "cyclone", "grapple", "bounce", "slam", "meteor", "draw", "flail"]
	if blocked and react == "trip": q.st = "open"; q.t = 0.0; q.v = Vector2(-q.face * 2.0, 0); q.hp -= o.dmg; blocked = false; w.emit("pup_open", {"p": at, "d": dir}); return      # under it
	if blocked:
		if o.heavy: q.st = "open"; q.t = 0.0; q.v = Vector2(-q.face * 5.0, 0); blocked = false; w.emit("pup_open", {"p": at, "d": dir})
		else: w.emit("pup_block", {"p": at, "d": dir})
		return
	if react != "": _react(q, o, react, dir, at, part); return
	if o.id == "rise" and q.kind in ["sword", "hand"] and part == "body" and q.hp > o.dmg: q.hp -= o.dmg; q.hurt_t = 0.18; q.st = "air"; q.t = 0.0; q.v = Vector2(dir.x * 2.0, N.lift); w.emit("pup_hit", {"id": q.id, "p": at, "d": dir, "dmg": o.dmg, "heavy": false, "why": o.id, "stop": o.stop, "last": true}); return
	if part == "rope": _fell(q, "string", at); q.st = "limp"; q.v = Vector2(dir.x * 3.0, 0); return
	q.hp -= o.dmg; q.hurt_t = 0.18; w.emit("pup_hit", {"id": q.id, "p": at, "d": dir, "dmg": o.dmg, "heavy": o.heavy, "why": o.id, "stop": o.stop, "last": q.hp <= 0 or o.heavy})
	if q.kind == "hang" and q.hp > 0 and not o.heavy: q.turn_t = 0.3; return
	if q.hp > 0 and q.st == "air" and not o.heavy: q.v = Vector2(dir.x * 2.0, 7.0); return      # it stays up there with him
	if q.hp > 0 and not (o.heavy and q.kind != "shield"): q.st = "hurt"; q.t = 0.0; q.v = Vector2(signf(dir.x if absf(dir.x) > 0.2 else q.p.x - w.me.p.x) * N.back, 0); return
	_throw(q, dir, at)
## 4.0: what the blow does to him, not only what it takes. push: back; juggle: stays up; pop: up; trip: off his feet; launch, carry: he flies; spike: into the floor
func _react(q: Puppet, o: Dictionary, k: String, dir: Vector2, at: Vector2, part: String) -> void:
	var lo: float = q.y + HALF.y; var high: bool = q.st in ["air", "hurl", "pulled"] or q.kind != "drop" and q.p.y > lo + 0.5; var side := signf(dir.x) if absf(dir.x) > 0.2 else signf(q.p.x - w.me.p.x + 0.01); var d: float = o.dmg * (HIT.rope if part == "rope" else 1.0)
	if q.st == "tell" and holds(q, o, part): q.nerve += 1; if q.nerve >= 2: q.wild = maxf(q.wild, 1.2)      # stopped once is his fault, not twice
	if q.wild > 0.0 and q.ripe <= 0.0 and holds(q, o, part): q.hp = maxf(1.0, q.hp - d * 0.3); q.hurt_t = 0.18; w.emit("pup_hit", {"id": q.id, "p": at, "d": dir, "dmg": d, "heavy": false, "why": o.id, "stop": 0.0, "last": false, "react": "wild"}); return      # he was pulled up again: now he comes through it
	q.hp -= d; if q.hp <= 0 and holds(q, o, part): q.hp = 1.0; if q.ripe <= 0: q.ripe = N.ripe * (1.6 if part == "rope" else 1.0); w.emit("pup_ripe", {"p": q.p, "k": q.kind, "string": part == "rope"})
	if part == "rope" and q.ripe > 0.0: q.st = "ripe"; q.t = 0.0; q.v = Vector2.ZERO; q.lock = false; q.hurt_t = 0.18; w.director.done(q); w.emit("pup_hit", {"id": q.id, "p": at, "d": dir, "dmg": d, "heavy": o.heavy, "why": o.id, "stop": o.stop, "last": true, "react": "string"}); return
	q.hurt_t = 0.18; w.emit("pup_hit", {"id": q.id, "p": at, "d": dir, "dmg": d, "heavy": o.heavy, "why": o.id, "stop": o.stop, "last": q.hp <= 0 or k not in ["push", "juggle"], "react": k, "mate": o.has("mate"), "high": high})
	if q.hp <= 0:
		if part == "rope": _fell(q, "string", at); q.st = "limp"; q.v = Vector2(dir.x * 3.0, 0); return
		_throw(q, dir, at); if k == "spike": q.v = Vector2(side * 5.0, -30.0); q.to = null
		elif k == "driven": q.v = w.me.hit_dir * 28.0; q.to = null; q.pose = "flat"
		elif k in ["pop", "up", "juggle"] and q.to == null: q.v = Vector2(side * 9.0, 15.0)
		return
	if q.kind in ["hang", "acro"]: q.turn_t = 0.3; return
	if q.kind == "shield" and not high:
		if k in ["push", "juggle", "trip"]: q.st = "open" if q.st == "open" else "hurt"; q.v = Vector2(side * N.back * 0.6, 0)
		else: q.st = "open"; q.v = Vector2(side * 6.0, 0); w.emit("pup_open", {"p": at, "d": dir})
		q.t = 0.0; return
	q.soft = holds(q, o, part); q.lock = false; q.t = 0.0; q.spin = side; var less: float = 0.7 * q.jug
	if o.id == "bounce" and high and w.me.air.on(): q.jug += 1; q.st = "air"; q.v = Vector2(side * 0.6, w.me.air.L.sink); q.pose = "flat"; return      # his back is the step
	if k in ["push", "juggle"] and high: q.jug += 1; q.pose = "spin" if w.me.air.on() else ""; q.st = "air"; q.v = Vector2(side * 2.2, maxf(3.0, 8.4 - less)); return
	if k in ["upper", "tossed", "turn", "driven"]: w.me.air.react(q, k); return
	match k:
		"push", "juggle": q.st = "hurt"; q.v = Vector2(side * N.back, 0)
		"pop": q.st = "air"; q.v = Vector2(side * 1.5, 13.5)
		"up": q.st = "air"; q.v = Vector2(side * 2.5, 14.5)
		"trip": q.st = "air"; q.v = Vector2(side * 2.0, 8.5)
		"launch":
			if o.id == "rise": q.st = "air"; q.v = Vector2(dir.x * 2.0, N.lift)
			else: throw_(q, Vector2(side * 17.0, 6.5), "launch")
		"carry": throw_(q, Vector2(side * 21.0, 8.0) if w.me.v.length() < 12.0 else w.me.v.normalized() * 23.0 + Vector2(0, 4.0), "carry")
		"kicked": throw_(q, Vector2(side * (w.me.air.A.push[0] + w.me.air.A.push[1] * w.me.air.v0), w.me.air.A.push[2]), "launch")
		"spike": throw_(q, Vector2(side * 3.0, -32.0), "spike")
	if q.st == "air" and q.kind == "drop" and q.p.y > lo + 2.0: q.v.y = minf(q.v.y, 6.0)
## 14.0: his strings hold him. What can be hammered from the floor does not end him
func holds(q: Puppet, o: Dictionary, part: String) -> bool: return w.has("hold") and q.kind in ["sword", "drop", "shield"] and o.id in K.SOFT and not (o.id == "hook" and q.ripe > 0.0)
## he flies and lives: what he meets on the way takes more from him, and from that one too
func throw_(q: Puppet, v: Vector2, how: String) -> void:
	if how in ["hurl", "carry"]: q.soft = false
	w.director.done(q); q.st = "hurl"; q.t = 0.0; q.v = v; q.how = how; q.hits = {}; q.hurls += 1; q.z = 0.0; q.lock = false; q.spin = signf(v.x + 0.01); q.to = _king_ahead(q, signf(v.x), 22.0) if how == "hurl" else null
## he points somewhere: the king's hand only when it lies that way and nobody of theirs does
func along(q: Puppet, d: Vector2):
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled"): return null
	for z in list: if z != q and z.up() and z.st != "come" and z.p.distance_to(q.p) < 14.0 and (z.p - q.p).normalized().dot(d) > 0.93: return null
	var best := 22.0; var to = null; for l in b.alive(): if l.out and (l.p - q.p).normalized().dot(d) > 0.72: var x: float = l.p.distance_to(q.p); if x < best: best = x; to = l
	return to
func _king_ahead(q: Puppet, side: float, far: float):
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled"): return null
	var best := far; var to = null; for l in b.alive(): if l.out and (l.p.x - q.p.x) * side > -1.0: var d: float = l.p.distance_to(q.p); if d < best: best = d; to = l
	return to
## he comes against something: is that the end of him?
func _bump(q: Puppet, d: float, why: String) -> bool:
	if q.knots > 0: if why == "each": return false
	if q.knots > 0: w.emit("splat", {"p": q.p, "v": q.v, "why": why, "last": true}); w.strong.knot("thrown"); return true
	q.hp -= d; if q.soft and q.hp <= 0: q.hp = 1.0; if q.ripe <= 0: q.ripe = N.ripe; w.emit("pup_ripe", {"p": q.p, "k": q.kind})
	q.hurt_t = 0.18; w.emit("splat", {"p": q.p, "v": q.v, "why": why, "last": q.hp <= 0}); if q.hp > 0: return false
	_fell(q, why, q.p); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": q.v * Vector2(-0.3 if why == "wall" else 0.6, 0.5)}); q.done = true; return true
func _hurl(q: Puppet, dt: float, lo: float) -> void:
	if q.kind == "disc": _disc(q, dt); return
	if q.to != null and (q.to.cut or not q.to.out): q.to = null
	if q.to: q.v = (q.to.p - q.p).normalized() * N.at_him
	else: q.v.y -= T.GRAV * (1.1 if q.hits.has("off") else 1.0 * w.me.air.L.g / T.GRAV if q.how == "arc" else 0.45 if q.how != "spike" else 0.0) * dt
	q.p += q.v * dt
	if q.to and q.to.rect().grow(0.5).has_point(q.p): var limb = q.to; _fell(q, "king", q.p); w.emit("bowl", {"p": q.p, "d": q.v.normalized(), "row": row, "k": q.kind}); w.foe.bowled(limb, q.p, q.v.normalized()); q.done = true; return
	for z in list:
		if z == q or not z.up() or z.st in ["come", "snared"] or q.hits.has(z) or not z.rect().grow(0.55).has_point(q.p): continue
		q.hits[z] = true; w.emit("bowl", {"p": z.p, "d": q.v.normalized(), "row": row + 1, "small": true}); var o := {"id": "bump" if q.soft else "flail", "dmg": HIT.each + q.thrown * 0.5, "stg": 24.0, "heavy": true, "stop": 0.0, "react": "launch" if q.how != "spike" else "pop"}; struck(z, o, Vector2(signf(q.v.x + 0.001), 0.2), z.p, "body"); if _bump(q, HIT.each + q.thrown * 0.6, "each"): return
	if q.hits.has("off") and w.solid_at(q.p + Vector2(signf(q.v.x) * (q.half.x + 0.05), 0.0)): q.v.x *= -0.3
	elif absf(q.v.x) > 4.0 and w.solid_at(q.p + Vector2(signf(q.v.x) * (q.half.x + 0.05), 0.0)):
		if _bump(q, HIT.wall + q.thrown, "wall"): return
		q.st = "air"; q.v = Vector2(-signf(q.v.x) * 3.0, 6.0); q.t = 0.0; q.thrown = 0.0; return
	if q.p.y < lo - 14.0: _fell(q, "edge", q.p); q.done = true; return
	if q.p.y > lo or q.v.y > 0: return
	var fl: float = w.floor_under(q.p.x, q.p.y - q.half.y + 0.9)
	if fl < q.y - 0.6 and not q.hits.has("off"): q.hits["off"] = true; w.emit("ring_out", {"p": q.p}); q.v = Vector2(q.v.x * 0.6, minf(q.v.y, -6.0))
	if q.hits.has("off"): return
	q.p.y = lo; var hard: bool = q.how == "spike"; w.emit("floored", {"p": Vector2(q.p.x, q.y), "hard": hard, "v": q.v})
	if hard:
		for z in list: if z != q and z.up() and z.st not in ["come", "snared", "hurl"] and absf(z.p.x - q.p.x) < HIT.shock and absf(z.p.y - q.p.y) < 1.2: struck(z, {"id": "bump" if q.soft else "flail", "dmg": 8.0, "stg": 6.0, "heavy": false, "stop": 0.0, "react": "pop"}, Vector2(signf(z.p.x - q.p.x + 0.001), 1), z.p, "body")
	if _bump(q, HIT.land + q.thrown, "floor"): return
	q.thrown = 0.0; q.t = 0.0; q.jug = 0
	if hard: q.st = "air"; q.v = Vector2(signf(q.v.x) * 2.0, 9.5)      # he bounces: there is time for one more
	else: q.st = "down"; q.v = Vector2(q.v.x * 0.5, 0)
## the shield he tore away: flat, through everybody, back once from the wall
func _disc(q: Puppet, dt: float) -> void:
	if q.to != null and (q.to.cut or not q.to.out): q.to = null
	if q.to: q.v = (q.to.p - q.p).normalized() * N.at_him
	else: q.v.y = move_toward(q.v.y, 0.0, 9.0 * dt)
	q.p += q.v * dt; if q.to and q.to.rect().grow(0.5).has_point(q.p): w.emit("bowl", {"p": q.p, "d": q.v.normalized(), "row": row, "k": "disc"}); w.foe.bowled(q.to, q.p, q.v.normalized()); q.done = true; return
	for z in list:
		if z == q or not z.up() or z.st in ["come", "snared"] or q.hits.has(z) or not z.rect().grow(0.6).has_point(q.p): continue
		q.hits[z] = true; w.emit("bowl", {"p": z.p, "d": q.v.normalized(), "row": row + 1, "small": true}); struck(z, {"id": "flail", "dmg": 34.0, "stg": 26.0, "heavy": true, "stop": 0.0, "react": "launch"}, Vector2(signf(q.v.x + 0.001), 0.2), z.p, "body")
	if q.p.y < q.y + 0.5: q.p.y = q.y + 0.5; q.v.y = maxf(q.v.y, 0.0)
	if w.solid_at(q.p + Vector2(signf(q.v.x) * 0.6, 0.0)) and q.jug == 0: q.jug = 1; q.v = Vector2(-q.v.x, 1.5); q.hits.clear(); q.t = 0.0; w.emit("disc_wall", {"p": q.p, "d": q.v.normalized()}); return
	if q.jug > 0 and w.me and q.p.distance_to(w.me.p) < 1.4 or q.t > 1.1 or q.jug > 0 and w.solid_at(q.p): w.emit("pup_break", {"k": "disc", "p": q.p, "v": q.v * 0.4}); q.done = true
func _throw(q: Puppet, dir: Vector2, at: Vector2) -> void:
	_fell(q, "blow", at); q.st = "fly"; q.t = 0.0; var side := signf(dir.x) if absf(dir.x) > 0.2 else signf(q.p.x - w.me.p.x + 0.01); q.v = Vector2(side * N.fly, N.fly_up); q.to = null
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled"): return
	var best := float(N.far); for l in b.alive(): if l.out: var d: float = l.p.distance_to(q.p) - 6.0 * float((l.p.x - q.p.x) * side > 0); if d < best: best = d; q.to = l
func _run_down(z: Puppet, q: Puppet) -> void:
	if z.knots > 0: w.strong.struck(z, {"id": "flail", "dmg": 14.0, "stg": 20.0, "heavy": true, "stop": 0.0}, q.v.normalized(), q.p, "body")
	else: _throw(z, q.v.normalized(), z.p)
func leave_ring(q: Puppet) -> void: if q.ring: left.append([q.ring, float(N.stays)]); q.ring.v = Vector2.ZERO; q.ring = null; w.emit("ring_stays", {"p": q.p})
func _fell(q: Puppet, why: String, at: Vector2) -> void:
	w.director.done(q); q.ripe = 0.0; leave_ring(q)
	q.st = "gone"; felled += 1; row = row + 1 if row_t > 0 else 1; row_t = 2.5; q.t = 0.0; q.to = null; if w.me: w.me.save_up(N.bank, "puppet")
	w.emit("pup_down", {"p": q.p, "at": at, "why": why, "row": row}); var g = q.g; if g == null or list.any(func(z): return z.g == g and z.up()): return
	g.done = true; var more: bool = w.me and w.me.hearts < w.me.most and not w.me.dead; if more: w.me.hearts += 1
	w.emit("cleared", {"p": q.p, "heart": more})
## its blade met his: it stands there, open
func met(at: Vector2) -> void:
	for q in list: if q.st in ["cut", "bash"] and q.p.distance_to(at) < 0.6: q.st = "rest"; q.t = -(float(N.met) - rest_of()); q.v = Vector2(-q.v.x * 0.35, 0); return
func tell_of(q: Puppet) -> float: return float({"sword": N.tell_cut, "drop": N.tell_drop, "shield": N.tell_bash, "acro": N.tell_club}.get(q.kind, 1.0)) * TELL[w.ease]
func rest_of() -> float: return float(N.rest) * REST[w.ease]
## may this one strike now? The answer comes from the director, who also has the king and the iron in his list
func _may(q: Puppet) -> bool:
	if beat > 0 or w.me.dead or w.me.lift_t > 0 or w.me.safe > 0.5: return false
	var b = w.foe; if b and b.on and b.st in ["roar", "phase", "head"] or not w.director.seen(q.p): return false
	if list.reduce(func(s, z): return s + int(z.st in STRIKES), 0) >= (2 if w.ease == 2 else 1): return false
	var z := Rect2(q.p.x - 0.8, q.y, 1.6, HANG) if q.kind == "drop" else Rect2(q.p.x if q.face > 0 else q.p.x - ZONE["cut" if q.kind == "sword" else "bash"], q.y, ZONE["cut" if q.kind == "sword" else "bash"], 1.7)
	return w.director.ask(q, {"sword": "cut", "drop": "fall", "shield": "bash"}[q.kind], z)
func _hang(q: Puppet, dt: float) -> void:
	q.turn_t = maxf(0, q.turn_t - dt); var c := Vector2(q.x0, q.y + q.tx + float(N.long)); var a: float = (N.acro_wide if q.kind == "acro" else N.wide) * sin(q.t * N.slow); var to := c + Vector2(sin(a), -cos(a)) * N.long; q.v = (to - q.p) / dt if dt > 0 else Vector2.ZERO; q.p = to
	q.ring.p = q.p + Vector2(0, N.ring); q.ring.v = q.v; q.ring.on = true
func tick(dt: float) -> void:
	if not on or w.me == null: return
	var pl = w.me; beat = maxf(0, beat - dt); row_t = maxf(0, row_t - dt)
	for g in groups:
		if g.awake or g.done or pl.p.x < (g.q[4] if g.q.size() > 4 else g.q[0] - 14.0) or pl.p.x > g.q[1] + 4 or absf(pl.p.y - g.q[2]) > 16: continue
		_wake(g)
	_rest(dt, pl)
func _wake(g: Dictionary) -> void:
	g.awake = true; var who: Array = g.q[3]; var n: int = who.size(); if n > 1: n = mini(n, 4) + (int(n > 4) if w.ease == 2 else -1 if w.ease == 0 and n > 1 else 0)
	for i in n:
		var z := put(who[i][0], who[i][1], g.q[2], g.q[0] + 0.7, g.q[1] - 0.7, who[i][2] if who[i].size() > 2 else 0.0); z.g = g
		if g.q[0] == LANE: z.x0 -= 3.4      # he goes along the bell as well: no line on the floor behind which nothing happens
		if z.kind == "hand" and w.stage: for l in w.stage.lifts: if absf(l.drum.get_center().x - z.p.x) < 4: l.hand = z
func _rest(dt: float, pl) -> void:
	_clubs(dt, pl)
	for i in range(left.size() - 1, -1, -1):
		left[i][1] -= dt; if left[i][1] <= 0 and pl.a != left[i][0]: left[i][0].on = false; w.emit("string_gone", {"p": left[i][0].p}); left.remove_at(i)
	for q in list:
		if q.knots > 0: if q.st != "snared": w.strong.one(dt, pl)
		if q.knots > 0 or q.done: continue
		_one(q, dt, pl); if q.st not in STRIKES and w.director.has(q): w.director.done(q)
	list = list.filter(func(q): return not q.done)
func _one(q: Puppet, dt: float, pl) -> void:
	q.pp = q.p; if w.me.air.hold > 0.0 and w.me.air.on() and q.struck_t < 0.15 and q.hurt_t > 0.0: return      # the blow holds the two it is about
	if q.st not in ["air", "hurl", "pulled"]: q.pose = ""
	q.t += dt; q.struck_t += dt; q.wild = maxf(0.0, q.wild - dt); q.hurt_t = maxf(0, q.hurt_t - dt); var lo: float = q.y + HALF.y; var dx: float = pl.p.x - q.p.x; var near: bool = absf(dx) < N.see and absf(pl.p.y - q.y) < 12.0 and not pl.dead
	if q.up() and _crushed(q): return
	if q.ripe > 0.0 and q.st != "snared": _limp(q, dt); if q.st == "ripe": return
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
				if q.g and q.g.q[0] == LANE: for z in list: if z != q and z.up() and z.g == q.g and (z.p.x - q.p.x) * signf(dx) > 0.0 and absf(z.p.x - pl.p.x) < absf(dx): want = dx - signf(dx) * 7.4      # in the lane one comes, the other one stands behind him and waits
				if q.stare > 0.0: q.stare -= dt; want = 0.0      # one of them comes flying at him: he stands and looks
				var go: float = N.run if absf(dx) > N.near + 2.0 else N.walk; q.v.x = clampf(want * 3.0, -go, go); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1)
				if absf(dx) < N.near and absf(pl.p.y - q.p.y) < 2.6 and q.t > 0.35 and _may(q): _tell(q)
			else:
				var go2: float = N.run if absf(dx) > N.near else N.walk * 1.7; q.v.x = clampf(dx * 2.5, -go2, go2); q.p.x = clampf(q.p.x + q.v.x * dt, q.x0, q.x1); if absf(dx) < 1.4 and pl.p.y < q.p.y and q.t > 0.5 and _may(q): _tell(q)
		"tell":
			q.v = Vector2.ZERO; var need := tell_of(q)
			if q.kind == "drop":
				if q.t < need * N.lock: q.tx = clampf(pl.p.x + pl.v.x * 0.08, q.x0, q.x1); q.p.x = move_toward(q.p.x, q.tx, 14.0 * dt)
				elif not q.lock: q.lock = true; w.emit("pup_lock", {"p": Vector2(q.p.x, q.y)})
			elif q.kind == "sword" and q.t < need * 0.7: q.face = signf(dx) if absf(dx) > 0.1 else q.face
			if q.t < need: return
			q.nerve = 0; q.t = 0.0; q.st = {"sword": "cut", "drop": "fall", "shield": "bash"}[q.kind]; q.v = Vector2(q.face * (N.cut_v if q.kind == "sword" else N.bash_v), 0) if q.kind != "drop" else Vector2(0, -N.drop); w.emit("pup_go", {"p": q.p, "k": q.kind, "d": q.face})
		"hang":
			_hang(q, dt); if q.kind == "acro": _acro(q, dt, pl, near)
		"strung": pl.wv.rope.hangs(q, dt)
		"work": q.face = 1.0
		"air":
			if q.kind == "disc": q.done = true; w.emit("pup_break", {"k": "disc", "p": q.p, "v": q.v}); return
			q.v.y -= N.fall * dt; q.p += q.v * dt; q.p.x = clampf(q.p.x, q.x0, q.x1); if q.p.y <= lo and q.v.y <= 0: q.p.y = lo; q.jug = 0; q.st = "work" if q.kind == "hand" else "down" if w.has("weave") else "hurt"; q.t = 0.0; q.v = Vector2(q.v.x * 0.5, 0) if q.st == "down" else Vector2.ZERO; if q.st == "down": w.emit("floored", {"p": Vector2(q.p.x, q.y), "hard": false, "v": q.v})
		"hurl": _hurl(q, dt, lo)
		"pulled": q.p = q.pull_a.lerp(q.pull_b, smoothstep(0.0, 1.0, q.t / w.me.wv.W.pull)); if q.t >= w.me.wv.W.pull: q.st = "air"; q.t = 0.0; q.v = Vector2(0, 8.5)
		"down": q.v.x = move_toward(q.v.x, 0, 22 * dt); q.p.x += q.v.x * dt if q.p.x + q.v.x * dt > q.x0 and q.p.x + q.v.x * dt < q.x1 else 0.0; if q.t > (0.35 if q.ripe > 0.0 else DOWN * REST[w.ease]): q.t = 0.0; q.hurls = 0; q.st = "lie" if q.kind == "drop" else "work" if q.kind == "hand" else "wait"
		"snared", "mate": pass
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
			for z in list: if z != q and z.up() and z.st != "come" and not q.hits.has(z) and z.rect().grow(0.5).has_point(q.p): q.hits[z] = true; w.emit("bowl", {"p": z.p, "d": q.v.normalized(), "row": row + 1, "small": true}); _run_down(z, q)
			if q.to == null and (w.solid_at(q.p + Vector2(signf(q.v.x) * 0.4, -0.5)) or q.t > N.fly_t): w.emit("pup_break", {"k": q.kind, "p": q.p, "v": q.v}); q.done = true
		"limp":
			q.v.y -= T.GRAV * dt; q.p += q.v * dt; if q.p.y <= lo + 0.01 or q.t > 1.5: q.p.y = maxf(q.p.y, lo); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": q.v * Vector2(1, -0.3)}); q.done = true
## he hangs there with his head down until somebody ends it, or until his strings pull him up again
func _limp(q: Puppet, dt: float) -> void:
	q.ripe -= dt; if q.ripe <= 0.0:
		q.hp = life(q.kind) * N.ripe_life; if q.st == "ripe": q.st = "lift" if q.kind == "drop" else "wait"; q.t = 1.0; q.lock = false
		q.wild = N.wild; beat = 0.0; w.director.done(q); w.emit("pup_back", {"p": q.p}); return
	if q.st in ["hurt", "air", "hurl", "down", "pulled", "snared"]: return
	if q.st != "ripe": w.director.done(q); q.st = "ripe"; q.t = 0.0; q.lock = false
	q.v = Vector2.ZERO; q.p.y = maxf(q.y + HALF.y, q.p.y - 14.0 * dt); if q.y + HALF.y > q.p.y: q.p.y = q.y + HALF.y
## up on the trapeze: a club, said before, at where he was
func _acro(q: Puppet, dt: float, pl, near: bool) -> void:
	if absf(pl.p.x - q.p.x) > 0.3: q.face = signf(pl.p.x - q.p.x)
	if q.turn_t > 0 or not near or pl.p.y > q.p.y + 3.0 or pl.lift_t > 0: q.club = minf(q.club, N.acro_every * 0.5); return
	var was := q.club; var all: float = float(N.acro_every) * REST[w.ease] + tell_of(q); q.club += dt * float(was > 0.0 or q.t > 0.8); var from: float = all - tell_of(q)
	if was < from and q.club >= from: w.emit("pup_tell", {"p": q.p, "k": "acro"})
	if q.club < all - 0.18: q.pull_a = pl.p + pl.v * 0.12
	if q.club < all: return
	q.club = 0.0; var d: Vector2 = (q.pull_a - q.p).normalized(); clubs.append({"p": q.p + d * 0.6, "v": d * float(N.club_v), "t": 0.0, "ours": false, "of": q}); w.emit("club_go", {"p": q.p, "d": d}); w.emit("pup_go", {"p": q.p, "k": "acro", "d": q.face})
func _clubs(dt: float, pl) -> void:
	for i in range(clubs.size() - 1, -1, -1):
		var c: Dictionary = clubs[i]; c.t += dt; if c.ours and c.of and c.of.up(): c.v = (c.of.p - c.p).normalized() * float(N.club_v) * 1.8
		c.p += c.v * dt; if w.solid_at(c.p) or c.t > 2.5: clubs.remove_at(i); w.emit("club_stuck", {"p": c.p}); continue
		if c.ours: if c.of and c.of.up() and c.of.rect().grow(0.3).has_point(c.p): clubs.remove_at(i); struck(c.of, {"id": "flail", "dmg": 30.0, "stg": 10.0, "heavy": true, "stop": 0.06, "react": "launch"}, c.v.normalized(), c.p, "body")
		if c.ours or not Rect2(c.p - Vector2(0.25, 0.25), Vector2(0.5, 0.5)).intersects(pl.body()): continue
		var g: float = pl.parry_t; var safe_: float = pl.safe; pl.hurt(c.p, "club"); if g > 0 and pl.parry_t <= 0: c.ours = true; c.t = 0.0
		elif safe_ <= 0 and pl.dash_t <= 0: clubs.remove_at(i)
func _tell(q: Puppet) -> void: q.st = "tell"; q.t = 0.0; q.lock = false; q.tx = w.me.p.x; w.emit("pup_tell", {"p": q.p, "k": q.kind})
## iron and the king do not look who stands there
func _crushed(q: Puppet) -> bool:
	if w.j: for z in w.j.presses: if z.st in ["down", "hold"] and Rect2(z.x0, z.y + w.j.PRESS.tall * (1 - z.k), z.x1 - z.x0, w.j.PRESS.tall).intersects(q.rect()): _fell(q, "press", q.p); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": Vector2.ZERO}); q.done = true; q.st = "gone"; return true
	var b = w.foe; if b == null or not b.on or not b.has_method("bowled") or q.st == "come" or b.st not in ["slam", "sweep", "chomp", "swing", "clap"]: return false
	if b.cur.v.length() > 9.0 and b.cur.rect().intersects(q.rect()): _fell(q, "king", q.p); w.emit("pup_break", {"k": q.kind, "p": q.p, "v": b.cur.v * 0.6}); q.done = true; q.st = "gone"; return true
	return false
## one of his ropes on the way is cut: whoever stands there and hung on it falls, also who had not come yet
func fell(x0: float, x1: float) -> void:
	for g in groups: if g.q[0] < x1 and g.q[1] > x0 and not g.done: if not g.awake: _wake(g)
	if w.has("hold"):      # 14.0: they come down and hang there, limp. The thread ends them; who does not care runs on
		for q in alive():
			if q.g == null or q.g.q[0] >= x1 or q.g.q[1] <= x0: continue
			w.director.done(q); if q.kind in ["hang", "acro"]: _fell(q, "stay", q.p); q.st = "limp"; q.v = Vector2(1.5, 2.5); continue
			q.hp = 1.0; q.wild = 0.0; q.ripe = float(N.ripe) * 2.2; q.lock = false; q.st = "air"; q.t = 0.0; q.v = Vector2(1.5, 5.0); w.emit("pup_ripe", {"p": q.p, "k": q.kind, "string": true})
	for q in alive(): if not w.has("hold") and q.g and q.g.q[0] < x1 and q.g.q[1] > x0: _fell(q, "stay", q.p); q.st = "limp"; q.t = -0.12 * absf(q.p.x - x0) * 0.2; q.v = Vector2(1.5, 2.5)
	for g in groups: if g.q[0] < x1 and g.q[1] > x0: g.awake = true; g.done = true
## the king loses a rope: everybody he holds falls
func drop_all() -> void:
	for q in alive():
		if q.ring: q.ring.on = false; q.ring = null
		w.director.done(q); q.st = "limp"; q.t = 0.0; q.v = Vector2.ZERO
## what a blade can meet: [s until it is there, where] (the gold star)
func coming(pl) -> Array:
	for q in list: if q.st == "cut" or q.st == "tell" and q.kind == "sword" and q.t > tell_of(q) - 0.16: var d: float = pl.p.x - q.p.x; if d * q.face > 0 and absf(pl.p.y - q.p.y) < 1.6: return [maxf(0.0, (absf(d) - 1.15 - T.HX) / N.cut_v) + (maxf(0.0, tell_of(q) - q.t) if q.st == "tell" else 0.0), q.p + Vector2(q.face * 1.2, 0.2)]
	return w.strong.coming(pl) if w.strong else [INF, Vector2.ZERO]
