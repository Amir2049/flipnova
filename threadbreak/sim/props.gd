extends RefCounted
# HIS PLAYS (15.0): the things on the king's way that are not thread. Every stretch is another of his shows with a machine of its own. Render-free. Plan: docs/2026-12-31-his-plays.md
#   ball    HIT sends it: it bowls over whoever stands there, opens crates, comes back from walls; who lands on it goes up. One that rolls at him is theirs until he hits it
#   pin     wood; ten with one ball: STRIKE          keg: HIT, and it bursts at the first thing it meets. Thrown by them its fuse burns: HIT it away in time
#   crates  a wall that a ball, a keg or a man out of a cannon opens (or he climbs it)
#   wave    a floor that moves          ship: sails as long as he stands on it, and runs aground
#   wind    a column of air: his scarf open = up          fan: HIT = one gust, and who stands before it flies
#   cannon  JUMP in, HIT = out. Some know where they shoot, some swing and he picks the moment; a soldier thrown into one is shot as well
const T := preload("res://sim/tune.gd")
const N := {"kick": 22.0, "roll": 1.6, "hits": 7.0, "bounce": 0.5, "up": 19.0, "again": 5.0, "let": 16.0, "dmg": 46.0, "stg": 13.0, "keg_v": 24.0, "keg_up": 5.0, "keg_g": 22.0, "fuse": 1.5, "wide": 3.2, "near": 2.6, "keg_dmg": 62.0, "keg_stg": 20.0, "blown": 17.0, "ship": 3.8, "back": 2.5, "lift": 11.0, "gust": 22.0, "far": 17.0, "fan": 2.6, "shot": 34.0, "wait": 5.0, "swing": 1.5, "man_stg": 34.0, "long": 2.5}
class Thing:
	var kind := ""; var p := Vector2.ZERO; var v := Vector2.ZERO; var r := 0.5; var st := "rest"; var t := 0.0; var home := Vector2.ZERO; var ours := true; var hits := {}; var turn := 0.0; var n := 0; var face := 1.0; var cool := 0.0; var grp := 0; var loan := false; var hall := false      # loan: rolled out of a mouth, never comes back; hall: only in the king's hall
	var a := 40.0; var from := 20.0; var till := 70.0; var to := Vector2.INF; var high := 6.0; var big := 1.0      # cannon: degrees; where it shoots, if it knows
	func rect() -> Rect2: return Rect2(p - Vector2(r, r), Vector2(r, r) * 2)
	func aim() -> Vector2: return Vector2(cos(deg_to_rad(a)), sin(deg_to_rad(a)))
	func mouth() -> Vector2: return p + Vector2(0, 1.15 * big) + aim() * 2.5 * big
	func barrel() -> Rect2: return Rect2(p.x - 1.5 * big, p.y + 0.8 * big, 3.0 * big, 2.0 * big)
var w; var things: Array = []; var walls := []; var waves := []; var ships := []; var winds := []; var chutes := []; var inside = null; var in_t := 0.0; var want := false; var shot := false; var struck_ := {}; var said := {}; var plays := []      # plays: [x from, x to, key]: which show this is
## ------------------------------------------------------------------ THE WAY OF HIS PLAYS, from the foot of the climb to the station. Floors, checkpoints and who stands where: one table a place
const SHOWS := [[-657.0, -522.0, "fair"], [-522.0, -431.0, "sea"], [-431.0, -341.0, "storm"], [-341.0, -240.0, "war"], [474.0, 484.0, "great"]]
const WHO := [[-617.0, -601.0, -36.0, [["sword", -611.0], ["sword", -607.0]], -654.0], [-533.4, -522.6, -36.0, [["sword", -530.0], ["sword", -526.0]], -552.0], [-392.6, -388.8, -38.6, [["sword", -390.0]], -412.0], [-380.6, -367.0, -38.6, [["sword", -378.0], ["sword", -372.5]]],
	[-330.0, -298.5, -39.5, [["hang", -312.5, 4.6]]], [-297.0, -241.0, -44.0, [["sword", -270.0], ["acro", -262.0], ["sword", -276.0], ["drop", -256.0], ["shield", -250.0]]], [-43.0, 6.0, -60.0, [["sword", -22.0], ["shield", -14.0], ["acro", -15.0], ["sword", -5.0]]]]
const CREW := [[0.05, "sword"], [0.22, "keg"], [0.38, "sword", "sword"], [0.56, "keg"], [0.70, "keg", "drop"], [0.86, "keg"]]
func build() -> void:
	plays = SHOWS.duplicate()
	# THE FAIR: a ball and ten pins; the wall it opens; balls that roll at him; kegs
	w.box(-657, -600, -48, -36); var arch = w.box(-641.0, -640.0, -30.6, 12.0, "drape"); arch.slick = true      # the arch of his stage: whoever sails down from the climb comes in under it, at the ball
	ball(-637.0, -36.0); pins_at(-628.4, -36.0, 10); crates(-619.6, -618.0, -36.0, 5.0)
	w.anchor(-609.0, -27.4)
	w.box(-597, -557, -48, -36); chute(crates(-560.0, -557.0, -36.0, 5.0), -561.0, -33.6, -1.0, 2.5)
	w.box(-553.5, -522, -48, -36); keg(-548.0, -36.0); keg(-540.5, -36.0); crates(-535.6, -534.0, -36.0, 4.0)
	# THE SEA: waves under a ring; his ship; four rings over the water for who misses it
	w.anchor(-514.5, -28); wave(-520.0, -36.8, 4.6, Vector2(0.0, 0.8), 3.0, 0.0); wave(-512.6, -36.8, 4.6, Vector2(0.9, 0.0), 3.6, 0.0)
	w.box(-507, -491, -48, -37); ship(-490.6, -474.6, -37.3, 39.6, Vector2(-424.0, -36.0), CREW)
	for x in [-481.0, -468.0, -455.0, -442.0]: w.anchor(x, -26.8)
	# THE STORM: up on the wind; the fan; three that breathe in turns, under the old rings
	w.box(-431.5, -416, -48, -36); w.anchor(-409, -26.4); wind(-415.0, -403.0, -50.0, -25.0)
	w.box(-402, -365, -48, -38.6); bell(-400.7, -38.6, Vector2(-418.0, -36.0), -403.0, -366.0); bell(-382.6, -38.6, Vector2(-384.4, -38.6), -381.4, -366.0); fan(-366.6, -38.6, -1.0)      # 16.0: THE LANDING: room to come down, the guard, the rope, then two who spar
	for q in [[-374, -28.4], [-362, -27.4], [-350.5, -28.6]]: w.anchor(q[0], q[1])
	for q in [[-363.5, 1.1], [-353.0, 2.2]]: wind(q[0], q[0] + 8.0, -52.0, -27.0, 3.3, q[1])
	w.box(-341, -326, -48, -39.5); w.anchor(-319, -30); w.anchor(-307.5, -31.5)
	# THE WAR: a gun that knows where it shoots, through a wall; one he aims himself, and kegs, where BIG JAW comes down
	cannon(-332.0, -39.5, {"to": Vector2(-291.0, -44.0), "high": 12.0}); w.box(-298, -240, -66, -44); crates(-297.9, -296.3, -44.0, 8.0)
	cannon(-284.0, -44.0, {"from": 14.0, "till": 58.0}); keg(-273.0, -44.0); keg(-261.0, -44.0)
	# further on: what he has learnt, among the old places
	keg(-34.0, -60.0); keg(-11.0, -60.0); var u: float = w.Stage.X0; keg(u + 55.5, 4.0); ball(u + 56.0, 4.0); keg(u + 240.0, 4.0)
	# THE GREAT CANNON: the biggest gun of the house, and his own face in the way
	var a: Rect2 = w.ARENA; var x: float = a.position.x + w.Stage.SHIFT; face = crates(x - 2.2, x - 1.0, a.position.y, 17.0); face.slick = true; cannon(x - 5.6, a.position.y, {"to": Vector2(x + 11.0, a.position.y), "high": 10.0, "big": 1.7})
var face = null      # his portrait before the hall
const CHECKS := {1: Vector2(-651, -36), 2: Vector2(-551, -36), 4: Vector2(-428, -36)}
func bare() -> void:      # the tests put down what they need
	things.clear(); waves.clear(); ships.clear(); winds.clear(); chutes.clear(); plays.clear(); inside = null; for c in walls: c.on = false
	walls.clear()
# ------------------------------------------------------------------ putting things down
func _new(kind: String, x: float, y: float, r: float) -> Thing: var z := Thing.new(); z.kind = kind; z.r = r; z.p = Vector2(x, y + r); z.home = z.p; things.append(z); return z
func ball(x: float, y: float, r := 1.05) -> Thing: return _new("ball", x, y, r)
func keg(x: float, y: float) -> Thing: return _new("keg", x, y, 0.62)
func fan(x: float, y: float, d := 1.0, _far := 17.0) -> Thing: var z := _new("fan", x, y, 1.0); z.face = d; z.cool = 0.0; z.t = 9.0; return z
func bell(x: float, y: float, to: Vector2, x0: float, x1: float) -> Thing: var z := _new("bell", x, y, 1.0); z.to = to; z.from = x0; z.till = x1; z.t = 9.0; return z      # HIT it: everything between x0 and x1 stands there again, and he before it
func pins_at(x: float, y: float, n: int) -> void: for i in n: var z := _new("pin", x + i * 0.62, y, 0.45); z.r = 0.45; z.p.y = y + 0.8; z.home = z.p; z.grp = int(x * 10); z.n = n
func crates(x0: float, x1: float, y: float, h: float) -> Object: var s = w.box(x0, x1, y, y + h); walls.append(s); return s
func wave(x: float, y: float, wide: float, amp: Vector2, every: float, at: float) -> Object: var s = w.box(x, x + wide, y - 0.5, y, "thin"); s.deck = true; waves.append({"s": s, "c": Vector2(x, y - 0.5), "amp": amp, "every": every, "at": at}); return s
func ship(x0: float, x1: float, y: float, far: float, to := Vector2.INF, crew := []) -> Dictionary: var s = w.box(x0, x1, y - 2.4, y); s.kind = "car"; var o := {"s": s, "x": x0, "y": y, "far": far, "st": "wait", "v": 0.0, "t": 0.0, "to": to if to != Vector2.INF else Vector2(x1 + far + 7.0, y), "crew": crew, "n": 0, "off": 0.0}; ships.append(o); return o
func wind(x0: float, x1: float, y0: float, y1: float, every := 0.0, at := 0.0) -> Dictionary: var o := {"r": Rect2(x0, y0, x1 - x0, y1 - y0), "every": every, "at": at, "k": 1.0}; winds.append(o); return o
func cannon(x: float, y: float, o := {}) -> Thing:
	var z := _new("cannon", x, y, 1.0); z.p = Vector2(x, y); z.home = z.p; z.big = o.get("big", 1.0); z.from = o.get("from", 20.0); z.till = o.get("till", 70.0); z.a = lerpf(z.from, z.till, 0.5); z.face = 1.0
	if o.has("to"): z.to = o.to; z.high = o.high; for i in 4: z.a = clampf(rad_to_deg(_way_to(z.mouth(), z.to, z.high).angle()), 5.0, 82.0)
	return z
func chute(s, x: float, y: float, d: float, every: float) -> void: chutes.append({"s": s, "p": Vector2(x, y), "d": d, "every": every, "t": 0.0})
## a burning keg from a to b
func lob(a: Vector2, b: Vector2) -> Thing: var z := _new("keg", a.x, a.y, 0.62); var u := 1.15; z.loan = true; z.ours = false; z.st = "lob"; z.v = Vector2((b.x - a.x) / u, (b.y - a.y) / u + 0.5 * N.keg_g * u); return z
func _way_to(a: Vector2, b: Vector2, high: float) -> Vector2: var top := maxf(a.y, b.y + T.HY) + high; var vy := sqrt(2.0 * T.GRAV * (top - a.y)); return Vector2((b.x - a.x) / (vy / T.GRAV + preload("res://sim/player.gd")._fall_t(top - b.y - T.HY)), vy)
func aboard(q) -> void: for o in ships: if q.p.x > o.s.r.position.x - 1 and q.p.x < o.s.r.end.x + 1: q.deck = o.s
# ------------------------------------------------------------------ another try from x
func again(x: float) -> void:
	inside = null; shot = false; for z in things.duplicate(): if z.loan: things.erase(z)
	for z in things: z.p = z.home; z.v = Vector2.ZERO; z.st = "rest" if not z.hall else "gone"; z.t = 9.0 if z.kind in ["fan", "bell"] else 0.0; z.ours = true; z.hits = {}; z.cool = 0.0; if z.to == Vector2.INF: z.a = lerpf(z.from, z.till, 0.5)
	for s in walls: s.on = s.r.position.x > x
	for o in ships: _home(o)
	for c in chutes: c.t = 0.0
func _home(o: Dictionary) -> void: o.st = "wait"; o.v = 0.0; o.n = 0; o.off = 0.0; o.s.r.position = Vector2(o.x, o.y - 2.4); o.s.d = Vector2.ZERO
func play_at(x: float) -> String:
	for q in plays: if x >= q[0] and x < q[1]: return q[2]
	return ""
# ------------------------------------------------------------------ what HIT can work
func targets() -> Array:
	var out := []; var me = w.me; if me == null: return out
	for z in things: if absf(z.p.x - me.p.x) < 9.0 and (z.kind in ["ball", "keg"] and z.st not in ["gone", "come"] or z.kind == "pin" and z.st == "rest" or z.kind == "fan" and z.t > N.fan or z.kind == "bell" and z.t > 1.2 and me.ground and me.counter_t <= 0.0 and not w.puppets.list.any(func(q): return q.up() and absf(q.p.x - me.p.x) < 6.0) and (z.p.x - me.p.x) * me.face > 0.0): out.append({"r": z.rect(), "what": z, "foe": true, "part": "prop", "v": z.v})
	return out
func struck(z: Thing, o: Dictionary, dir: Vector2, at: Vector2, _part := "prop") -> void:
	var side: float = signf(dir.x) if absf(dir.x) > 0.25 else signf(z.p.x - w.me.p.x + 0.001) if absf(z.p.x - w.me.p.x) > 0.3 else w.me.face; var more: float = maxf(0.0, w.me.speed() - 9.0) * 0.6 + (5.0 if o.heavy else 0.0)
	match z.kind:
		"ball":
			w.emit("kick", {"p": at, "d": dir, "k": "ball", "back": not z.ours, "stop": o.stop}); if dir.y < -0.7 and z.ours: return      # on top of it: he bounces, it stays
			z.ours = true; z.st = "roll"; z.t = 0.0; z.n = 0; z.hits = {}; z.v = Vector2(side * (N.kick + more), 5.0 if dir.y < 0.55 else 19.0)
		"keg": w.emit("kick", {"p": at, "d": dir, "k": "keg", "back": not z.ours, "stop": o.stop}); z.ours = true; z.st = "fly"; z.t = 0.0; z.hits = {}; z.v = Vector2(side * (N.keg_v + more), N.keg_up if dir.y < 0.55 else 17.0); if dir.y < -0.7: _boom(z)
		"pin": _pin(z, Vector2(side * 14.0, 7.0), null)
		"fan": _gust(z)
		"bell": _once_more(z)
func _pin(z: Thing, v: Vector2, by) -> void:
	if z.st != "rest": return
	z.st = "fly"; z.v = v + Vector2(z.p.x - z.home.x, 0) + Vector2(sin(z.home.x * 7.0) * 3.0, absf(cos(z.home.x * 5.0)) * 6.0); z.t = 0.0; w.emit("pin", {"p": z.p, "v": z.v}); if by == null: return
	by.n += 1; if by.n == z.n and z.n >= 6: w.emit("strike", {"p": z.p, "n": z.n}); if w.me: w.me.save_up(30.0, "strike")
## once more from the ring: his rope is tied again (it stays won), who stood there stands there, and the thread takes him back
func _once_more(z: Thing) -> void:
	z.t = 0.0; w.emit("once_more", {"p": z.p}); for s in w.stays.list: if s.x > z.from and s.x < z.till and s.cut: s.cut = false; s.won = true; s.t = 9.0
	for q in w.puppets.list.duplicate(): if q.p.x > z.from - 2.0 and q.p.x < z.till + 2.0 and q.knots == 0: w.puppets.leave_ring(q); w.director.done(q); w.puppets.list.erase(q)
	for g in w.puppets.groups: if g.q[0] > z.from and g.q[1] < z.till: g.awake = false; g.done = false
	w.me.lift_to(z.to, false)
## one gust: whoever stands before it is off his feet, and nothing holds him but the edge
func _gust(z: Thing) -> void:
	z.t = 0.0; w.emit("gust", {"p": z.p, "d": z.face})
	for q in w.puppets.list: if _in_wind(z, q.p) and q.up() and q.st not in ["come", "snared", "hang"]:
		if q.knots > 0: w.strong.shove(9.0)
		else: w.puppets.throw_(q, Vector2(z.face * N.gust, 9.0), "hurl"); q.thrown = 10.0
	for o in things: if o != z and o.kind in ["ball", "keg", "pin"] and _in_wind(z, o.p) and o.st not in ["gone", "come"]:
		if o.kind == "pin": _pin(o, Vector2(z.face * 14, 6), null)
		else: o.ours = true; o.st = "roll" if o.kind == "ball" else "fly"; o.t = 0.0; o.hits = {}; o.v = Vector2(z.face * N.gust, 5.0)
func _in_wind(z: Thing, p: Vector2) -> bool: var d: float = (p.x - z.p.x) * z.face; return d > 0.0 and d < N.far and p.y > z.p.y - 1.5 and p.y < z.p.y + 4.0
## a wall of crates opens
func open(s, p: Vector2, v: Vector2) -> bool:
	if not s in walls or not s.on: return false
	s.on = false; w.emit("crates", {"s": s, "p": p, "v": v}); return true
## he runs into it so fast that it gives way (sim/player.gd _step)
func burst(s, pl) -> bool: return (shot or pl.v.length() > 20.0) and open(s, pl.p, pl.v)
# ------------------------------------------------------------------ in the cannon
func _enter(z: Thing, pl) -> void:
	inside = z; in_t = 0.0; want = false; pl._calm(); pl.a = null; pl.line = null; pl.wv.drop(); pl.flung = 0.0; pl.dash_t = 0.0; pl.zip_t = 0.0; pl.wish = false; pl.tbuf = 0.0; pl.jbuf = 0.0; pl.hit_buf = 0.0; pl.cl.wings = false; if pl.hit_t >= 0: pl._end()
	w.emit("load", {"p": z.p, "z": z})
## true: the cannon has him, no other rule does
func takes(pl, i: Dictionary, dt: float) -> bool:
	if inside == null: return false
	var z: Thing = inside; in_t += dt; if z.to == Vector2.INF: z.a = lerpf(z.from, z.till, 0.5 - 0.5 * cos(in_t * N.swing + PI * 0.5))
	pl.p = pl.p.lerp(z.mouth() - z.aim() * 0.4, 1.0 - exp(-22.0 * dt)); pl.v = Vector2.ZERO; pl.ground = false; pl.coyote = 0.0; pl.safe = maxf(pl.safe, 0.2); pl.face = signf(z.aim().x + 0.001)
	for k in ["hit_p", "jump_p", "dash_p", "thread_p"]: want = want or i.get(k, false)      # pressed a little early still counts
	if want and in_t > 0.22 or in_t > N.wait: _fire(z, pl)
	return true
func _fire(z: Thing, pl) -> void:
	inside = null; z.cool = 1.0; pl.p = z.mouth(); struck_ = {}
	if z.to != Vector2.INF: pl.throw_to(z.to, z.high + maxf(0.0, z.to.y + T.HY - pl.p.y) * 0.0)
	else: pl.v = z.aim() * N.shot; pl.flung = 1.3; pl.flung_d = signf(pl.v.x); pl.face = pl.flung_d; pl.safe = maxf(pl.safe, 1.0); pl.dash_ok = true; pl.jumping = false
	shot = true; w.emit("fire", {"p": z.mouth(), "d": z.aim(), "z": z, "big": z.big})
# ------------------------------------------------------------------ one step
func tick(dt: float, pl) -> void:
	var far: float = pl.p.x
	for o in waves: if absf(o.c.x - far) < 60.0: var at: Vector2 = o.c + o.amp * sin((w.time + o.at) * TAU / o.every); o.s.d = at - o.s.r.position; o.s.r.position = at
	for o in ships: if absf(o.s.r.position.x - far) < 90.0: _sail(o, dt, pl)
	for o in winds: if absf(o.r.get_center().x - far) < 50.0: _blow(o, dt, pl)
	for c in chutes: if c.s.on and far < c.p.x and far > c.p.x - 30.0 and absf(pl.p.y - c.p.y) < 14.0 and not pl.dead: _spit(c, dt)
	for z in things.duplicate(): if absf(z.p.x - far) < 60.0 or absf(z.home.x - far) < 40.0: _one(z, dt, pl)
	if shot: _ram(pl)
	var k := play_at(far); if k != "" and not said.has(k) and not pl.dead: said[k] = true; w.emit("play", {"k": k, "p": pl.p})
func _sail(o: Dictionary, dt: float, pl) -> void:
	var s = o.s; var on: bool = pl.ground and pl.ground_s == s; var was: Vector2 = s.r.position; o.t += dt
	match o.st:
		"wait": if on: o.st = "sail"; o.t = 0.0; w.emit("cast_off", {"p": pl.p})
		"sail":
			var over: bool = pl.p.x > s.r.position.x - 2.5 and pl.p.x < s.r.end.x + 2.5; o.v = move_toward(o.v, N.ship if over else 0.0, (2.0 if over else 5.0) * dt); s.r.position.x = minf(s.r.position.x + o.v * dt, o.x + o.far)
			while o.n < o.crew.size() and s.r.position.x - o.x >= o.far * o.crew[o.n][0]: _crew(o, o.crew[o.n], pl); o.n += 1
			if s.r.position.x >= o.x + o.far - 0.01:
				o.st = "aground"; o.t = 0.0; w.emit("aground", {"p": Vector2(s.r.end.x, s.r.end.y)}); if on or pl.p.x > s.r.position.x and pl.p.x < s.r.end.x and pl.p.y < s.r.end.y + 9.0: pl.throw_to(o.to, 5.0)
				for q in w.puppets.list: if q.deck == s and q.up() and q.knots == 0: w.puppets.throw_(q, Vector2(16.0, 9.0), "hurl"); q.deck = null
	o.off = o.off + dt if o.st != "wait" and not on and pl.p.x < s.r.position.x - 3.0 and pl.lift_t <= 0 else 0.0
	if o.off > N.back: _home(o); w.emit("ship_back", {"p": s.r.get_center()}); for q in w.puppets.list: if q.deck == s: q.done = true
	s.r.position.y = o.y - 2.4 + (0.22 * sin(w.time * 1.7) if o.st != "aground" else -0.3); s.d = s.r.position - was; if o.off > N.back: s.d = Vector2.ZERO; o.off = 0.0
	for q in w.puppets.list: if q.deck == s: q.p += s.d; q.pp += s.d; q.x0 += s.d.x; q.x1 += s.d.x; q.tx += s.d.x; q.y += s.d.y
func _crew(o: Dictionary, c: Array, pl) -> void:
	var r: Rect2 = o.s.r
	for k in c.slice(1):
		if k == "keg": var bx: float = clampf(pl.p.x + 1.0, r.position.x + 2.0, r.end.x - 1.0) + N.ship * 1.15; w.emit("lob", {"p": Vector2(bx + 15.0, r.end.y + 11.0)}); lob(Vector2(bx + 15.0, r.end.y + 11.0), Vector2(bx, r.end.y))
		else: var x: float = r.end.x - 2.2 if pl.p.x < r.get_center().x else r.position.x + 2.2; var q = w.puppets.put(k, x, r.end.y, r.position.x + 0.7, r.end.x - 0.7, 13.0); q.deck = o.s
func _blow(o: Dictionary, dt: float, pl) -> void:
	if o.every > 0.0: var u: float = fmod(w.time + o.at, o.every) / o.every; o.k = move_toward(o.k, 1.0 if u < 0.62 else 0.0, dt * 5.0)
	if o.k < 0.5 or pl.ground or pl.a or pl.line or pl.dash_t > 0 or pl.lift_t > 0 or pl.flung > 0 or not o.r.grow(0.3).has_point(pl.p): return
	if pl.cl.wings:
		pl.v.y = move_toward(pl.v.y, N.lift * clampf((o.r.end.y - pl.p.y) / 2.5, -0.4, 1.0), (T.GRAV * T.FALL + 60.0) * dt); if pl.v.y > 2.0 and not said.has("up"): said["up"] = true; w.emit("wind_up", {"p": pl.p})
	elif pl.v.y < 0.0: pl.v.y += T.GRAV * 0.5 * dt
func _spit(c: Dictionary, dt: float) -> void:
	c.t += dt; if c.t < c.every: return
	c.t = 0.0; var z := ball(c.p.x, c.p.y - 0.8, 0.8); z.loan = true; z.ours = false; z.st = "roll"; z.v = Vector2(c.d * 10.5, 1.0); w.emit("spat", {"p": c.p, "d": c.d})
func _solid(p: Vector2):
	for s in w.solids: if s.on and s.kind != "thin" and s.r.has_point(p): return s
	return null
func _near(z: Thing, r: Rect2, more := 0.0) -> bool: return Vector2(clampf(z.p.x, r.position.x, r.end.x), clampf(z.p.y, r.position.y, r.end.y)).distance_to(z.p) < z.r + more
func _one(z: Thing, dt: float, pl) -> void:
	z.t += dt; z.cool = maxf(0.0, z.cool - dt)
	match z.kind:
		"ball": _ball(z, dt, pl)
		"keg": _keg(z, dt, pl)
		"pin":
			if z.st == "fly":
				z.v.y -= T.GRAV * 0.7 * dt; z.p += z.v * dt; z.turn += dt * 11.0; if z.t > 1.4: z.st = "gone"
			elif z.st == "rest" and pl.speed() > 13.0 and z.rect().intersects(pl.body()): _pin(z, pl.v * 0.8, null)
		"cannon":
			if inside == null and z.cool <= 0 and (z.big == 1.0 or w.strong == null or w.strong.q == null) and not pl.ground and not pl.dead and pl.lift_t <= 0 and pl.v.y < 4.0 and pl.a == null and z.barrel().intersects(pl.body()): _enter(z, pl)
			if z.cool <= 0 and inside != z:
				for q in w.puppets.list: if q.st == "hurl" and q.knots == 0 and (z.barrel().grow(0.4).has_point(q.p) or q.p.distance_to(z.mouth()) < 1.2): z.cool = 1.4; q.p = z.mouth(); w.puppets.throw_(q, z.aim() * N.shot, "hurl"); q.thrown = 26.0; w.emit("man_shot", {"p": q.p, "d": z.aim()}); break
func _away(z: Thing, pl) -> void:      # gone: another one is let down where it lay
	if z.loan: things.erase(z); return
	if z.t > N.again and absf(pl.p.x - z.home.x) < 34.0 and (not z.hall or w.foe and w.foe.on and w.foe.st not in ["die", "dead"]): z.st = "come"; z.p = z.home + Vector2(0, 13); z.v = Vector2.ZERO; z.ours = true; z.hits = {}; w.emit("let_down", {"p": z.home, "k": z.kind})
func _come(z: Thing, dt: float) -> void: z.p.y -= N.let * dt; if z.p.y <= z.home.y: z.p.y = z.home.y; z.st = "rest"; z.t = 0.0
## falls, rolls, comes back from walls. true: it touched the floor
func _fall(z: Thing, dt: float, g: float) -> bool:
	z.v.y -= g * dt; z.p += z.v * dt; z.turn -= z.v.x * dt / z.r; var down := false; var fl: float = w.floor_under(z.p.x, z.p.y - z.r + maxf(0.4, -z.v.y * dt * 1.5))
	if z.p.y - z.r <= fl and z.v.y <= 0.0: z.p.y = fl + z.r; down = true
	var side := signf(z.v.x); var s = _solid(z.p + Vector2(side * z.r, -z.r * 0.3)) if absf(z.v.x) > 0.5 else null
	if s != null:
		if z.ours and absf(z.v.x) > N.hits and open(s, z.p, z.v): z.v.x *= 0.85
		else: z.p.x = (s.r.position.x - z.r) if side > 0 else (s.r.end.x + z.r); z.hits["wall"] = true; if absf(z.v.x) > 6.0: w.emit("ball_wall", {"p": z.p, "k": z.kind})
		if z.hits.has("wall"): z.hits.erase("wall"); z.v.x *= -N.bounce; z.hits["hard"] = true
	return down
func _ball(z: Thing, dt: float, pl) -> void:
	if z.st == "gone": _away(z, pl); return
	if z.st == "come": _come(z, dt); return
	if z.st == "rest" and absf(z.v.x) < 0.05 and pl.p.distance_to(z.p) > 6.0: return
	if _fall(z, dt, T.GRAV): z.v.y = -z.v.y * 0.4 if z.v.y < -8.0 else 0.0; z.v.x = move_toward(z.v.x, 0.0, N.roll * (6.0 if absf(z.v.x) < 5.0 else 1.0) * dt)
	if z.p.y < z.home.y - 16.0 or z.loan and z.t > 9.0: z.st = "gone"; z.t = 0.0; w.emit("ball_gone", {"p": z.p}); return
	if absf(z.v.x) < 0.05 and z.st == "roll" and z.t > 0.5: z.st = "rest"; z.v.x = 0.0; if z.loan: z.st = "gone"
	var fast: bool = z.v.length() > N.hits
	if fast and z.ours: _bowl(z, z.v, N.dmg, N.stg)
	for q in things: if q.kind == "pin" and q.st == "rest" and fast and _near(z, q.rect(), 0.15): _pin(q, z.v * Vector2(0.8, 0) + Vector2(0, 5), z)
	for q in things: if q.kind == "keg" and q.st in ["rest", "lit"] and fast and _near(z, q.rect()): _boom(q)
	if pl.dead or pl.lift_t > 0 or inside or not _near(z, pl.body(), 0.05): return
	if not z.ours:
		if absf(z.v.x) > 4.0 and pl.p.y - T.HY < z.p.y + z.r * 0.55: pl.hurt(z.p, "ball"); return
	if pl.v.y < -3.0 and pl.p.y - T.HY > z.p.y and not pl.a: pl.v.y = N.up * (1.12 if pl.jump_down else 1.0); pl.ground = false; pl.coyote = 0.0; pl.dash_ok = true; pl.jumping = false; w.emit("ball_up", {"p": z.p + Vector2(0, z.r)}); return
	if fast or not pl.ground: return      # along the floor he pushes it before him; where it cannot go he goes past it
	var side := signf(z.p.x - pl.p.x); if side * pl.v.x > 1.0 and _solid(z.p + Vector2(side * (z.r + 0.1), 0)) == null: z.p.x = pl.p.x + side * (T.HX + z.r); z.v.x = pl.v.x; z.st = "roll"; z.t = 0.0; z.ours = true
## whoever stands where it flies
func _bowl(z, v: Vector2, dmg: float, stg: float) -> bool:
	var hit := false; var d := v.normalized()
	for q in w.puppets.list:
		if not q.up() or q.st in ["come", "snared"] or z.hits.has(q) or not _near(z, q.rect(), 0.1): continue
		z.hits[q] = true; hit = true; w.emit("bowl", {"p": q.p, "d": d, "row": z.hits.size(), "small": true, "by": z.kind}); w.puppets.struck(q, {"id": "prop", "dmg": dmg, "stg": stg, "heavy": true, "stop": 0.03, "react": "launch"}, Vector2(signf(v.x + 0.001), 0.35), q.p, "body"); w.puppets.blocked = false
		if q.knots > 0: z.v = Vector2(-v.x * 0.45, 8.0)
	var b = w.foe; if b and b.on and b.has_method("bowled"): for l in b.alive(): if l.out and not z.hits.has(l) and _near(z, l.rect()): z.hits[l] = true; hit = true; w.emit("bowl", {"p": z.p, "d": d, "row": 1, "k": z.kind}); b.bowled(l, z.p, d); z.v = Vector2(-v.x * 0.4, 9.0); break
	return hit
func _keg(z: Thing, dt: float, pl) -> void:
	match z.st:
		"gone": _away(z, pl)
		"come": _come(z, dt)
		"rest":
			if z.t < 0.0 and z.t + dt >= -0.02: _boom(z)
			for q in w.puppets.list: if q.st == "hurl" and q.t > 0.05 and _near(z, q.rect()): _boom(z); break      # thrown at it
		"lob": if _fall(z, dt, N.keg_g): z.st = "lit"; z.t = 0.0; z.v = Vector2.ZERO; w.emit("keg_down", {"p": z.p})
		"lit":
			for o in ships: if z.p.x > o.s.r.position.x and z.p.x < o.s.r.end.x and absf(z.p.y - z.r - o.s.r.end.y) < 1.0: z.p += o.s.d
			if z.t > N.fuse: _boom(z)
		"fly":
			var down := _fall(z, dt, N.keg_g); if z.p.y < z.home.y - 20.0: z.st = "gone"; z.t = 0.0; return
			var meets: bool = down and z.t > 0.15 or z.hits.has("hard") or z.t > 2.2
			for q in w.puppets.list: if q.up() and q.st not in ["come", "snared"] and _near(z, q.rect(), 0.1): meets = true
			for c in walls: if c.on and _near(z, c.r, 0.1): meets = true
			var b = w.foe; if b and b.on and b.has_method("bowled"): for l in b.alive(): if l.out and _near(z, l.rect(), 0.1): meets = true
			if meets: _boom(z)
func _boom(z: Thing) -> void:
	if z.st in ["gone", "come"]: return
	z.st = "gone"; z.t = 0.0; z.hits = {}; var pl = w.me; w.emit("boom", {"p": z.p, "ours": z.ours}); var was: float = z.r; z.r = N.wide
	for c in walls.duplicate(): if c.on and _near(z, c.r, -0.6): open(c, z.p, Vector2(signf(c.r.get_center().x - z.p.x) * 16.0, 8.0))
	for q in w.puppets.list.duplicate(): if q.up() and q.st not in ["come", "snared"] and _near(z, q.rect()) and not w.blocked(z.p + Vector2(0, 0.6), q.p): w.puppets.struck(q, {"id": "prop", "dmg": N.keg_dmg, "stg": N.keg_stg, "heavy": true, "stop": 0.05, "react": "launch"}, Vector2(signf(q.p.x - z.p.x + 0.001), 0.5), q.p, "body"); w.puppets.blocked = false
	var b = w.foe; if z.ours and b and b.on and b.has_method("bowled"): for l in b.alive(): if l.out and _near(z, l.rect()): b.bowled(l, z.p, (l.p - z.p).normalized()); break
	for q in things:
		if q == z or not _near(z, q.rect()): continue
		match q.kind:
			"pin": _pin(q, (q.p - z.p).normalized() * 14.0 + Vector2(0, 6), null)
			"ball": if q.st in ["rest", "roll"]: q.ours = true; q.st = "roll"; q.t = 0.0; q.hits = {}; q.v = Vector2(signf(q.p.x - z.p.x) * 17.0, 7.0)
			"keg": if q.st in ["rest", "lit"]: q.st = "rest"; q.ours = z.ours; q.t = -0.12
	z.r = was; if pl.dead or pl.lift_t > 0 or inside: return
	var d: float = pl.p.distance_to(z.p)
	if z.ours:
		if d < N.near + 0.6 and pl.a == null: pl.v = Vector2(pl.v.x + signf(pl.p.x - z.p.x) * 5.0, maxf(pl.v.y, N.blown)); pl.ground = false; pl.coyote = 0.0; pl.dash_ok = true; pl.jumping = false; w.emit("blown", {"p": pl.p})
	elif d < N.near: pl.hurt(z.p, "keg")
## shot out of a cannon he is the ball himself
func _ram(pl) -> void:
	if pl.ground or pl.a or pl.dead or pl.lift_t > 0 or pl.flung <= 0.0: shot = false; return
	for q in w.puppets.list:
		if not q.up() or q.st in ["come", "snared"] or struck_.has(q) or not q.rect().grow(0.35).intersects(pl.body()): continue
		struck_[q] = true; w.emit("bowl", {"p": q.p, "d": pl.v.normalized(), "row": struck_.size(), "small": true, "by": "him"}); w.puppets.struck(q, {"id": "prop", "dmg": N.dmg, "stg": N.man_stg, "heavy": true, "stop": 0.06, "react": "launch"}, Vector2(signf(pl.v.x + 0.001), 0.3), q.p, "body"); w.puppets.blocked = false
		if q.knots > 0: shot = false; pl.flung = 0.0; pl.v = Vector2(-signf(pl.v.x) * 7.0, 13.0); return
