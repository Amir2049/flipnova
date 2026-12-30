extends RefCounted
# THE PUPPET KING: a giant that hangs on three ropes. There is no life bar: there are the ropes. Render-free, fixed steps. Plan: docs/2026-12-27-king.md
#   0  two hands: slam (a red place that locks, then falls), sweep along the floor (PARRY or jump), clap in the air        a hand that has struck lies there: get on it, cut the rope over it
#   1  one hand, and he spits rivets (HIT sends them back) and drops needles on strings: the strings stay for a while, as rings
#   2  the head on the last rope: it swings through the hall (PARRY or be above it) or drops with its jaw open. Its crown is out of reach without the thread
# A LIMB is a hand or the head: a box in the plane he moves in, a floor on top of it, a rope over it that can be hit, a ring on the rope
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd"); const Parts := preload("res://sim/parts.gd")
const ROPES := [330.0, 330.0, 420.0]      # what each rope takes
const FLAT := Vector2(3.0, 0.75); const SIDE := Vector2(1.15, 0.85); const EDGE := Vector2(0.8, 2.1); const HEAD := Vector2(2.6, 3.0)
const N := {
	"roar": 2.6, "think": [0.60, 0.42, 0.50], "tell_slam": [1.25, 1.15, 1.10], "lock": 0.56, "slam": 52.0, "stuck": [2.7, 2.5, 2.6], "short": 0.40, "lift": 1.0, "up": 10.4, "tied": 1.6,
	"tell_sweep": [0.90, 0.75, 0.70], "sweep": 25.0, "sweep_acc": 90.0, "wall": 1.9, "parried": 3.0,
	"tell_clap": [1.0, 0.9, 0.9], "clap": 44.0, "wide": 8.0, "clapped": 1.7, "clap_low": 5.0,
	"tell_spit": [1.0, 0.9, 0.8], "spit": 0.5, "bolt": 11.0, "back": 28.0, "rivets": [2, 3, 3], "bolt_dmg": 26.0, "bolt_stg": 45.0,
	"tell_needle": [1.0, 0.9, 0.8], "needle": 0.45, "needle_w": 0.55, "string_t": 6.0, "string_y": 12.6, "apart": 5.5,
	"tell_swing": 1.0, "swing_g": 45.0, "swing_a": 0.74, "passes": 1, "swing_hit": 8.0, "crash": 2.6, "tell_chomp": 1.20, "chomp": 50.0,
	"wave": [0.0, 12.0, 13.0], "wave_h": 1.0, "phase": 1.7, "head": 2.2, "toss": 17.0,
	"full": 100.0, "stagger": 3.4, "tough": 6.0, "tough_k": 0.35, "steady": 2.5, "calms": 6.0, "body": 0.18, "guard_stg": 40.0, "yank": 30.0, "trip": 40.0, "wait": 0.0, "platform": 4.0, "high": 4.0,
	"every": [3.0, 3.5, 3.5], "beside": 8.5, "who": [["sword", "sword"], ["sword", "drop", "sword"], ["sword", "sword", "sword"]],
	"reach": 19.0, "far": 42.0, "glide": 5.0, "rush": 16.0, "side": 21.0 }      # a sweep starts so far from him and goes so far; how fast he hangs along; how near to a wall
class Limb:
	var frayed := false; var fray_n := 0; var i := 0; var side := 0.0; var p := Vector2.ZERO; var pp := Vector2.ZERO; var v := Vector2.ZERO; var half := Vector2.ONE; var hp := 1.0; var HP := 1.0; var cut := false; var out := false      # out: it is in the plane he moves in
	var ring; var top; var end; var home := Vector2.ZERO; var tx := 0.0; var pose := "flat"; var limp := false; var hurt_t := 0.0; var toss := 0.0; var down := false
	func rect() -> Rect2: return Rect2(p - half, half * 2)
	func high() -> float: return p.y + half.y
	func rope() -> Rect2: return Rect2(p.x - 0.5, p.y + half.y + 0.3, 1.0, 4.4)      # where it can be cut
var w; var pl; var rng := RandomNumberGenerator.new()
var limbs: Array = []; var cur: Limb; var HP := 0.0; var hp := 0.0; var phase := 0
var st := "sleep"; var t := 0.0; var on := false; var last := ""; var fight_t := 0.0; var hold := 0.0; var again := 0; var left := 0; var side := 1.0; var a := 0.0; var av := 0.0; var lock := false
var stg := 0.0; var stg_t := 9.0; var tough := 0.0; var hurt_t := 0.0; var hitby := {}; var falls := 0; var guards := 0; var high_t := 0.0; var stolen := false
var waves := []; var bolts := []; var needles := []; var strings := []
# what the rest of the game asks of any boss
var x := 0.0; var px := 0.0; var y := 0.0; var vx := 0.0; var face := -1.0; var HW := 3.0; var H := 1.5; var fin := false; var trips := 0; var choke := 0.0; var rage := 0.0; var grips := {}; var parts := Parts.new(); var horn; var top
var room := Rect2(); var guest := false      # where he is: his hall, or (guest) a place on the way he reaches into
var fy := 0.0; var cx := 0.0; var mid := 0.0; var run := Vector2.ZERO      # cx: where he hangs now, his ropes run on rails: he comes along with him. mid: the middle of the hall. run: from where to where a sweep goes

func setup(world, player, seed_ := 7) -> void:
	w = world; w.foe = self; pl = player; rng.seed = seed_; room = w.ARENA; fy = room.position.y; mid = room.get_center().x; cx = mid
	for i in 3:
		var l := Limb.new(); l.i = i; l.side = [-1.0, 1.0, 0.0][i]; l.HP = ROPES[i]; HP += l.HP; l.top = w.box(0, 1, -90, -89, "thin"); l.top.on = false; l.top.hid = true; l.ring = w.anchor(0, 0, true); l.ring.on = false
		l.end = w.anchor(0, 0); l.end.kind = "end"; l.end.on = false; l.home = Vector2(cx + l.side * 12.5, fy + N.up); limbs.append(l)
	for i in 3: var q = w.anchor(0, 0); q.kind = "string"; q.on = false; strings.append(q)
	cur = limbs[1]; horn = cur.ring; top = cur.top; pl.targets = Callable(self, "targets"); pl.strike = Callable(self, "struck"); pl.on_guard = Callable(self, "guarded"); pl.on_steal = Callable(self, "robbed"); w.ties.b = self; parts.b = self; parts.w = w; reset()
## ph 0: everything whole. Otherwise he goes on with the ropes he has already cut
func reset(ph := 0) -> void:
	w.trap = {}; w.ties.reset(); w.fires.clear(); w.door(false); w.puppets.clear(); _fresh(ph)
## only what is his own: on the way (give_back) his small ones and the threads of the player go on
func _fresh(ph: int) -> void:
	st = "sleep"; t = 0; on = false; waves.clear(); bolts.clear(); needles.clear(); fight_t = 0; hitby = {}; stg = 0; stg_t = 9; tough = 0; falls = 0; guards = 0; high_t = 0; hold = 0; again = 0; last = ""; called = 1.0; dry = 0; phase = ph; cx = mid
	for q in strings: q.on = false
	for l in limbs:
		if ph == 0: l.cut = false
		l.hp = 0.0 if l.cut else l.HP; l.frayed = false; l.fray_n = 0; l.limp = l.cut; l.v = Vector2.ZERO; l.hurt_t = 0; l.toss = 0; l.down = false; l.out = l.cut or l.i < 2; l.pose = "flat" if l.i < 2 else "head"; l.half = FLAT if l.i < 2 else HEAD
		l.p = Vector2(cx + l.side * 17.0, fy + FLAT.y) if l.cut else Vector2(l.home.x, fy - 9.0) if l.i < 2 else Vector2(cx, fy + 16.0); l.pp = l.p; l.end.on = l.cut; l.end.p = Vector2(cx + l.side * 15.0, fy + 15.5)
	if ph >= 2: limbs[2].out = true; limbs[2].p = Vector2(cx, fy + 14.0); limbs[2].pp = limbs[2].p
	for s in w.solids: if s.kind == "thin" and not s.deck and not limbs.any(func(l): return l.top == s): s.on = true; s.t = 0
	_sum(); _show_as(alive()[-1]); for l in limbs: _tops(l)
## tests and pictures: as if the first N ropes had been cut
func skip(n: int) -> void:
	for i in n: limbs[i].cut = true
	reset(n)
func wake() -> void: on = true; weaken(); w.door(true); go("roar", cur.i); w.emit("roar", {"p": Vector2(cx, fy + 14)})
## what was cut of him on the way (sim/stays.gd)
func weaken() -> void:
	HP = 0.0; for l in limbs: l.HP = ROPES[l.i] * w.stays.holds(); HP += l.HP; l.hp = 0.0 if l.cut else l.HP
	_sum()
func go(s: String, who := -1) -> void:
	st = s; t = 0.0; lock = false; stolen = false; if s in ["think", "lift", "phase", "stagger", "die", "leave", "clapped", "stuck"]: w.director.done(self)
	if who >= 0: _show_as(limbs[who])
func _show_as(l: Limb) -> void: cur = l; horn = l.ring; top = l.top
## ON THE WAY he reaches in from behind the set (sim/stage.gd): the same hands, the same warnings, the same rules, nothing of him can be cut there
func lend(r: Rect2) -> void:
	guest = true; room = r; fy = r.position.y; mid = r.get_center().x; cx = mid; waves.clear(); bolts.clear(); needles.clear(); stolen = false
	for l in limbs: l.out = l.i < 2; l.limp = false; l.down = false; l.toss = 0; l.v = Vector2.ZERO; l.half = FLAT if l.i < 2 else HEAD; l.pose = "flat" if l.i < 2 else "head"; l.p = Vector2(cx + l.side * 12.5, fy + 26.0); l.pp = l.p
	go("think", 0)
func reach(k: String, i: int) -> void:
	limbs[2].out = i == 2; if i == 2: limbs[2].p = Vector2(cx, fy + 15.0)
	if k == "sweep": limbs[i].p.x = minf(limbs[i].p.x, pl.p.x - 8.0)
	tell(k, limbs[i]); if k == "sweep": run.y = room.end.x - 2.0 if side > 0 else room.position.x + 2.0
func dismiss() -> void: go("leave")
## the floor under him goes down, and what he does with it
func sink(d: float) -> void:
	room.position.y += d; fy += d; if st in ["tell_clap", "clap", "clapped"]: hold += d; if st != "tell_clap": for q in hands(): q.p.y += d
	if st in ["stuck", "stagger"]: for q in limbs: if q.down or q == cur: q.p.y += d
func give_back() -> void:
	if not guest: return
	guest = false; room = w.ARENA; fy = room.position.y; mid = room.get_center().x; w.director.done(self); _fresh(phase)
func alive() -> Array: return limbs.filter(func(l): return not l.cut and (l.i < 2 or phase >= 2))
func hands() -> Array: return limbs.filter(func(l): return not l.cut and l.i < 2)
func _sum() -> void: hp = limbs.reduce(func(s, l): return s + l.hp, 0.0)
func n(k: String) -> float:
	var q = N.get(k, 1.0); var f := float(q[phase]) if q is Array else float(q); if w.ease != 1 and EASE.has(k.get_slice("_", 0)): f *= float(EASE[k.get_slice("_", 0)][w.ease])
	return f * float(ANGRY[k.get_slice("_", 0)][grade]) if grade > 0 and ANGRY.has(k.get_slice("_", 0)) else f
## HE COMES BACK: whoever has cut him down meets him again, quicker, and with one more idea each time.  II: every hand can fall twice and the floor shakes from the first rope on.  III: after one hand the other one sweeps back
## what he chose on the title: time to see it and time to cut
const EASE := {"tell": [1.30, 1.0, 0.80], "think": [1.25, 1.0, 0.65], "stuck": [1.30, 1.0, 0.85], "clapped": [1.3, 1.0, 0.92], "bolt": [0.85, 1.0, 1.1]}
const ANGRY := {"tell": [1.0, 0.87, 0.78], "think": [1.0, 0.8, 0.6], "stuck": [1.0, 0.92, 0.85], "bolt": [1.0, 1.1, 1.2]}
## a rope that hangs free gives way to the blade, a rope that is taut (his hand lies there) does not. This is what makes waiting for his mistake better than hammering: with 1.2 loops of buttons with closed eyes cut him down in 17 of 28 fights (docs/2026-12-27-king.md)
const HANGS := [0.6, 0.35, 0.25]; const TAUT := 2.0
var grade := 0; var back_ := false      # back_: this sweep is the answer to the other one
func pairs() -> bool: return phase == 1 or grade > 0 and phase == 0
func body() -> Rect2: return cur.rect()
func open() -> bool: return st in ["stuck", "stagger", "clapped"]
func soft() -> bool: return open()
func in_front(_at: Vector2) -> bool: return false
func down_for() -> float: return n("stagger")
func face_at() -> Vector2: return limbs[2].p if phase >= 2 else Vector2(cx, fy + 14.5)      # where his mouth is
## the standing picture of the title: he hangs there and breathes, nothing is decided
func pose(dt: float) -> void:
	st = "think"; t = 1.0; fight_t += dt * 0.7; for l in limbs: l.pp = l.p; l.out = l.i < 2; l.limp = false
	if dt <= 0: limbs[0].p = limbs[0].home - Vector2(0, 4.0); limbs[1].p = limbs[1].home - Vector2(0, 7.5)
	else: _fly(limbs[0], limbs[0].home + Vector2(1.0, -4.0 + 0.4 * sin(fight_t * 1.4)), 3.0, dt); _fly(limbs[1], limbs[1].home + Vector2(-2.0, -7.6 + 0.3 * sin(fight_t * 1.1)), 3.0, dt)
func anger() -> float: return 0.0 if hp <= 0 else clampf(float(phase) / 2.0 + 0.2 * float(st.begins_with("tell")), 0, 1)

# ------------------------------------------------------------------ what he does to it
func targets() -> Array:
	var out := []
	if on and hp > 0:
		for l in alive():
			if l.out: out.append({"r": l.rope(), "what": "rope%d" % l.i, "v": l.v})
		for l in alive():
			if l.out and not (st in ["slam", "sweep", "clap", "chomp"] and l == cur): out.append({"r": l.rect(), "what": "body%d" % l.i, "v": l.v})      # what rushes at him can be parried, not cut
	for b in bolts: if not b.mine: out.append({"r": Rect2(b.p - Vector2(0.4, 0.4), Vector2(0.8, 0.8)), "what": b, "v": b.v})
	return out
func struck(what, o: Dictionary, dir: Vector2, at: Vector2) -> void:
	if what is Dictionary:
		if o.fresh: _send_back(what)
		else: bolts.erase(what); w.emit("fizz", {"p": what.p})
		return
	var l: Limb = limbs[int(what.right(1))]; if l.cut or hp <= 0: return
	var rope: bool = what.begins_with("rope"); var d: float = o.dmg * (TAUT if open() else float(HANGS[grade])) if rope else o.dmg * N.body
	if not rope: w.emit("clank", {"p": at, "d": dir, "dmg": d}); hitby["body"] = hitby.get("body", 0.0) + d; l.hp = maxf(1.0, l.hp - d); _sum(); shove(o.stg); return      # the hand itself: it shakes him, the rope hardly feels it
	damage(l, minf(d, o.most), o.id, at, o.heavy or open(), dir, o); if hp > 0 and on: shove(o.stg * 0.45)
func damage(l: Limb, d: float, why: String, at: Vector2, heavy: bool, dir: Vector2, o: Dictionary) -> void:
	if not on or l.cut or hp <= 0: return
	if l.frayed: l.fray_n += 1
	if w.has("hold") and why in K.SOFT and l.hp - d <= 0.0 and (grade > 0 or l.fray_n < 14):      # 14.0: the last thread. The blade has frayed the rope, now it wants a swing, a throw, a fall, a parry
		d = 0.0; if not l.frayed: l.frayed = true; w.emit("frayed", {"p": at, "i": l.i})
		l.hp = maxf(1.0, minf(l.hp, l.HP * 0.04))
	l.hp = maxf(0.0, l.hp - d); hurt_t = 0.18; l.hurt_t = 0.18; hitby[why] = hitby.get(why, 0.0) + d; _sum()
	w.emit("boss_hit", {"p": at, "dmg": d, "heavy": heavy, "why": why, "d": dir, "stop": o.get("stop", 0.0), "blow": o.has("id"), "power": o.get("power", 0.0), "i": l.i, "left": l.hp / l.HP})
	if l.hp <= 0: _cut(l, why)
func _cut(l: Limb, why := "") -> void:
	l.cut = true; l.limp = true; l.down = false; l.ring.on = false; var at := Vector2(l.p.x, l.high() + 1.6); waves.clear(); bolts.clear(); needles.clear(); stg = 0; falls = 0
	for q in w.ties.lines.duplicate(): if l.ring in [q.a, q.b]: w.ties.untie(q, "gone")
	if pl.a == l.ring: pl._lost()
	l.end.on = l.i < 2; l.end.p = Vector2(clampf(l.p.x, room.position.x + 5.0, room.end.x - 5.0), fy + 15.5)
	w.emit("cut_rope", {"p": at, "i": l.i, "n": phase + 1, "why": why})
	if l.i == 2: w.puppets.drop_all(); hp = 0; on = false; go("die"); w.door(false); w.emit("boss_die", {"p": l.p}); return
	w.puppets.drop_all(); called = 5.0; phase += 1; _show_as(alive()[0]); go("phase"); again = 0; w.emit("phase", {"n": phase, "p": at})
	for z in limbs: if not z.cut: z.limp = false
## its balance: at 100 he goes limp, everything that still hangs falls to the floor
func shove(k: float) -> void:
	if not on or st in ["stagger", "roar", "phase", "head"]: return
	stg += k * (N.tough_k if tough > 0 else 1.0); stg_t = 0.0; if stg < N.full: return
	stg = 0; falls += 1; bolts.clear(); needles.clear(); for l in alive(): l.limp = true; l.down = false; _pose(l, "flat")
	go("stagger"); w.emit("fall", {"p": cur.p})
func guarded(_why: String) -> void:
	guards += 1; var l := cur; l.v = Vector2(-l.v.x * 0.15, 4.0); shove(N.guard_stg); if st == "stagger": return
	_pose(l, "flat"); l.limp = true; l.down = false; go("stuck", l.i); hold = N.parried; w.emit("reel", {"p": l.p, "why": "guard"})
func robbed() -> bool:
	if stolen or st not in ["sweep", "swing"] or cur.v.length() < 9.0: return false
	stolen = true; shove(20.0); return true
func yanked() -> void: shove(N.yank)
func ironed(why: String, dmg: float, s: float, at: Vector2, dir: Vector2) -> void: damage(cur, dmg, why, at, true, dir, {}); if on: shove(s)
## one of his own flew into him
func bowled(l: Limb, at: Vector2, dir: Vector2) -> void:
	pl.feat("bowl"); damage(l, w.puppets.N.dmg, "puppet", at, true, dir, {}); if on: shove(w.puppets.N.stg)
func _send_back(b: Dictionary) -> void: b.mine = true; b.t = 0.0; b.v = (face_at() - b.p).normalized() * N.back; w.emit("parry", {"p": b.p})

# ------------------------------------------------------------------ what he does
func _harm(l: Limb, why: String, less := 0.2) -> void:      # what hurts is smaller than what is seen, and nobody is hurt by the floor he stands on
	if pl.dead or pl.p.y - T.HY > l.high() - 0.25: return
	if pl.a and pl.riding and (pl.a == l.ring or why == "clap" and pl.a.boss): return      # what carries him does not strike him
	if l.rect().grow(-less).intersects(pl.body()): pl.hurt(Vector2(l.p.x, l.p.y), why)
func _pose(l: Limb, k: String) -> void:
	if l.i == 2 or l.pose == k: return
	l.pose = k; l.half = {"flat": FLAT, "side": SIDE, "edge": EDGE}[k]
func _fly(l: Limb, to: Vector2, speed: float, dt: float) -> void: var d := to - l.p; l.p += d.limit_length(minf(speed, d.length() * 9.0 + 0.6) * dt)
## how long this blow winds up: the second one of a pair is quicker
func winds() -> float: return n(st) * (0.68 if st == "tell_slam" and pairs() and again == 0 else 1.0)
func tx_of() -> float: return cur.tx
## what a blade can meet comes nearer: [s until it is there, where] (the gold star, view/signs.gd)
func coming() -> Array:
	if st not in ["sweep", "swing"] or cur.v.length() < 8.0: return [INF, Vector2.ZERO]
	var d: float = pl.p.x - cur.p.x; if d * cur.v.x <= 0 or absf(pl.p.y - cur.p.y) > cur.half.y + 0.9: return [INF, Vector2.ZERO]
	return [maxf(0.0, (absf(d) - cur.half.x - T.HX) / maxf(8.0, absf(cur.v.x))), Vector2(cur.p.x + signf(d) * (cur.half.x + 0.7), clampf(pl.p.y + 0.4, cur.p.y - cur.half.y, cur.p.y + cur.half.y))]
func _tied(l: Limb) -> bool: return w.ties.lines.any(func(q): return l.ring in [q.a, q.b])
func _in(at: float, l: Limb) -> float: return clampf(at, room.position.x + l.half.x + 0.3, room.end.x - l.half.x - 0.3)
func _hit_floor(l: Limb, why: String) -> void:
	w.emit("stomp", {"p": Vector2(l.p.x, fy), "why": why, "i": l.i}); for s in w.solids: if s.kind == "thin" and s.on and not s.deck and s.r.end.y < fy + 8 and s.r.position.y > fy + 3 and s.r.intersects(Rect2(l.p.x - l.half.x + 0.3, fy, l.half.x * 2 - 0.6, 12)) and not limbs.any(func(q): return q.top == s): s.on = false; s.t = N.platform; w.emit("platform_gone", {"s": s})
	if not guest and (phase >= 1 or grade > 0): for d in [-1.0, 1.0]: waves.append({"x": l.p.x + d * l.half.x, "px": l.p.x + d * l.half.x, "d": d, "y": fy, "go": 0.0})
## he lets some of them down: something to do while he thinks, and something to throw at him
var called := 7.0; var dry := 0
func _call() -> void:
	called = 0.0; var who: Array = N.who[phase].duplicate(); if w.ease == 2 or grade == 2: who.append("sword")
	var a0: float = room.position.x + 1.5; var a1: float = room.end.x - 1.5
	for i in who.size():
		var s: float = [1.0, -1.0, 1.7, -1.7][i]; var gx: float = pl.p.x + s * N.beside; if gx < a0 or gx > a1: gx = pl.p.x - s * N.beside * 0.6
		w.puppets.put(who[i], clampf(gx, a0, a1), fy, a0, a1, 15.0)
	w.emit("called", {"p": Vector2(pl.p.x, fy)})
func _next() -> void:
	if phase > 0 and pulled > 24.0: pulled = 0.0; w.stage.pull()
	if called > n("every") and w.puppets.alive().is_empty() and w.puppets.on: _call()      # it costs him no time: he pulls a string and goes on
	var bag := []; var h := hands(); var up := high_t > N.high
	if phase < 2:
		bag = ["slam", "slam", "slam", "sweep", "sweep"]; if h.size() == 2: bag += ["clap"]
		if phase == 1: bag += ["spit", "spit", "needle", "needle"]
		if up: bag = ["clap", "slam", "slam", "sweep"] if h.size() == 2 else ["spit", "needle", "slam", "slam"]; high_t = 0.0      # 3.1: the hall is wide, swinging is how one gets about: not every flight is answered with the hands
	else: bag = ["swing", "swing", "chomp", "chomp", "spit", "needle"]; if up: bag = ["swing", "chomp", "chomp", "needle", "spit"]; high_t = 0.0      # 5.1: he swung three times in seven, and there was nothing to do meanwhile but wait
	if dry >= 1: bag = ["slam", "sweep"] if phase < 2 else ["chomp", "swing"]      # 3.2: never two in a row that leave nothing open: that was half of the fight spent waiting
	bag = bag.filter(func(q): return q != last); var k: String = bag[rng.randi() % bag.size()]; last = k; again = 0; dry = dry + 1 if k in ["spit", "needle"] else 0
	var l: Limb = limbs[2] if phase >= 2 else h[0]
	if h.size() == 2 and phase < 2: var far: bool = k == "sweep"; l = h[0] if (absf(h[0].p.x - pl.p.x) < absf(h[1].p.x - pl.p.x)) != far else h[1]
	if k == "slam" and pairs(): again = 1
	tell(k, l)
func tell(k: String, l: Limb) -> void:
	if k != "sweep": back_ = false
	w.may(self, k); go("tell_" + k, l.i); l.limp = false; for q in limbs: q.ring.run += 1
	match k:
		"slam": _pose(l, "flat"); l.tx = l.p.x
		"sweep": _pose(l, "side"); side = 1.0 if l.p.x < pl.p.x else -1.0; var a0: float = room.position.x + 1.6; var a1: float = room.end.x - 1.6; run.x = clampf(pl.p.x - side * N.reach, a0, a1); run.y = clampf(run.x + side * N.far, a0, a1)
		"clap": for q in hands(): _pose(q, "edge")
		"needle": needles.clear(); for i in 3: needles.append({"x": clampf(pl.p.x + [0.0, -N.apart, N.apart][i], room.position.x + 1.5, room.end.x - 1.5), "t": 0.0})
		"swing": side = -1.0 if pl.p.x > mid else 1.0; left = int(N.passes)
		"chomp": l.tx = l.p.x
	w.emit("tell", {"k": k, "p": l.p, "face": face, "for": n("tell_" + k), "i": l.i})
func tick(dt: float) -> void:
	px = x; hurt_t = maxf(0, hurt_t - dt); for l in limbs: l.pp = l.p; l.hurt_t = maxf(0, l.hurt_t - dt); l.toss = maxf(0, l.toss - dt)
	t += dt
	if guest:
		if st == "leave":
			for l in limbs: l.p.y += 30.0 * smoothstep(0.0, 0.5, t) * dt
			if t > 1.3: give_back()
		elif st == "think":
			for l in hands(): _idle(l, dt)
			limbs[2].p.y += 24.0 * dt; limbs[2].out = limbs[2].out and limbs[2].p.y < fy + 24.0
		elif st != "sleep": _act(dt)
	elif not on:
		if st == "sleep" and pl.p.x > w.ARENA.position.x + 4 and pl.ground and not pl.dead: wake()
	else:
		fight_t += dt; pulled += dt; called += dt if w.puppets.alive().is_empty() else 0.0; stg_t += dt; tough = maxf(0, tough - dt); if stg_t > N.steady: stg = maxf(0, stg - N.calms * dt)
		high_t = high_t + dt if pl.p.y > fy + 7.5 else 0.0; _glide(dt); _act(dt)
	for l in limbs: _body(l, dt)
	_loose(dt); x = cur.p.x; y = cur.p.y - cur.half.y; HW = cur.half.x; H = cur.half.y * 2; vx = cur.v.x; face = -1.0 if pl.p.x < x else 1.0
func _act(dt: float) -> void:
	var l := cur; var ar: Rect2 = room
	if not "clap" in st: for q in alive(): if q != l or st in ["think", "tell_spit", "spit", "tell_needle", "needle", "phase"]: if not q.limp: _idle(q, dt)
	match st:
		"roar":
			for q in alive(): _idle(q, dt)
			if t > n("roar"): go("think")
		"phase":
			if t < n("phase"): return
			w.stage.pull(); if phase < 2: go("think"); return
			go("head", 2); limbs[2].out = true; w.emit("head", {"p": limbs[2].p})
		"head": _fly(l, Vector2(cx, fy + 11.0), 9.0, dt); if t > n("head"): go("think")
		"think": if t > n("think") and w.director.ask(self, "slam"): _next()
		"tell_slam", "tell_chomp":
			var need := winds(); if t < need * N.lock: l.tx = _in(pl.p.x + pl.v.x * 0.10, l)
			elif not lock: lock = true; w.emit("lock", {"p": Vector2(l.tx, fy), "w": l.half.x})
			_fly(l, Vector2(l.tx, fy + N.up + (3.0 if l.i == 2 else 0.0) + 1.6 * smoothstep(N.lock, 1.0, t / need)), 60.0, dt)
			if t > need: go("slam" if st == "tell_slam" else "chomp", l.i); w.emit("swoop", {"p": l.p, "i": l.i})
		"slam", "chomp":
			l.p.y -= (N.slam if st == "slam" else N.chomp) * dt; if l.p.y <= fy + l.half.y: l.p.y = fy + l.half.y
			_harm(l, st); if l.p.y <= fy + l.half.y: var twice: bool = st == "slam" and again > 0; _hit_floor(l, st); go("stuck", l.i); hold = N.short if twice else n("stuck")
		"stuck":
			if t > hold and not l.limp or t > hold and l.down:
				if (again > 0 and pairs() and l.i < 2 or grade >= 2 and last == "sweep" and not back_ and hold == 0.7) and not w.director.ask(self, "slam"): pass
				elif again > 0 and pairs() and l.i < 2: again -= 1; tell("slam", l)
				elif grade >= 2 and last == "sweep" and not back_ and hold == 0.7 and hands().size() == 2: back_ = true; tell("sweep", hands()[1] if l == hands()[0] else hands()[0])
				else: l.limp = false; go("lift", l.i); w.emit("up", {"p": l.p})
		"lift":
			var held := _tied(l); _pose(l, "flat"); var to := Vector2(l.p.x, fy + N.up + (1.0 if l.i == 2 else 0.0)); l.p.y = move_toward(l.p.y, to.y, (N.tied if held else 11.0 * smoothstep(0.0, 0.35, t) + 0.5) * dt)
			if absf(l.p.y - to.y) > 0.05: return
			if pl.ground and pl.ground_s == l.top: _toss(l)
			go("think")
		"tell_sweep":
			_fly(l, Vector2(run.x, fy + l.half.y), 70.0, dt); if t > n("tell_sweep"): l.v = Vector2.ZERO; go("sweep", l.i); w.emit("swoop", {"p": l.p, "i": l.i})
		"sweep":
			var s: float = move_toward(absf(l.v.x), N.sweep * ((0.8 if guest else 0.5) if stolen else 1.0), N.sweep_acc * dt); l.p.x += side * s * dt; l.v.x = side * s; _harm(l, "sweep", 0.1)
			if not w.trap.is_empty() and w.trap.y < l.p.y + l.half.y and (l.p.x + side * l.half.x - w.trap.x) * side > 0 and absf(l.p.x - w.trap.x) < l.half.x + 1.0:      # the string over the floor: he trips over it with his hand
				var tp := Vector2(w.trap.x, w.trap.y); w.trap = {}; trips += 1; w.ties.link("trip", tp); w.emit("trip", {"p": tp, "d": Vector2(side, 0)}); pl._feed("trap"); pl.feat("trap"); _pose(l, "flat"); l.limp = true; l.down = false; l.v = Vector2(side * 6.0, 4.0); go("stuck", l.i); hold = N.parried; shove(N.trip); return
			if (l.p.x - run.y) * side >= 0: l.p.x = run.y; w.emit("crash", {"p": l.p, "d": side, "i": l.i}); _pose(l, "flat"); l.limp = true; l.down = false; l.v = Vector2(-side * 5.0, 3.0); go("stuck", l.i); hold = N.wall; if grade >= 2 and hands().size() == 2 and not back_: hold = 0.7
		"tell_clap":
			if t < n("tell_clap") * N.lock: l.tx = clampf(pl.p.x + pl.v.x * 0.1, ar.position.x + 3.0, ar.end.x - 3.0); hold = clampf(pl.p.y, fy + N.clap_low, fy + 16.0)      # whoever is on the floor is under it
			for q in hands(): _fly(q, Vector2(clampf(l.tx + q.side * N.wide, ar.position.x + 0.9, ar.end.x - 0.9), hold), 70.0, dt)
			if t > n("tell_clap"): go("clap"); w.emit("swoop", {"p": Vector2(l.tx, hold), "i": 0})
		"clap":
			var there := true; for q in hands(): var to: float = l.tx + q.side * 0.9; q.p.x = move_toward(q.p.x, to, N.clap * dt); _harm(q, "clap", 0.1); there = there and absf(q.p.x - to) < 0.02
			if there: go("clapped"); w.emit("clap", {"p": Vector2(l.tx, hold)})
		"clapped":
			if t < n("clapped"): return
			for q in hands(): _pose(q, "flat")
			go("think")
		"tell_spit": if t > n("tell_spit"): _spit(); go("spit")
		"spit": if t > n("spit"): go("think")
		"tell_needle": if t > n("tell_needle"): go("needle"); _drop()
		"needle":
			for q in needles: if t < 0.14 and absf(pl.p.x - q.x) < N.needle_w: pl.hurt(Vector2(q.x + 0.1, pl.p.y), "needle")
			if t > n("needle"): needles.clear(); go("think")
		"tell_swing":
			var to: float = side * N.swing_a; _hang(l, dt, to); if t > n("tell_swing"): a = to; av = 0.0; go("swing", 2); w.emit("swoop", {"p": l.p, "i": 2})
		"swing": _swing(l, dt)
		"stagger":
			if t < n("stagger"): return
			tough = N.tough; w.emit("up", {"p": l.p}); for q in alive(): q.limp = false
			go("lift")
## his ropes run on rails under the roof. He follows him, slowly, and hangs still while the head swings and while something of him lies open
func _glide(dt: float) -> void:
	if st in ["roar", "phase", "head", "swing", "stagger", "stuck", "clap", "clapped"] or st == "tell_swing" and t > n("tell_swing") * N.lock: glide = 0.0; return
	var far: float = room.size.x / 2 - N.side; var to := clampf(pl.p.x, mid - far, mid + far); var most: float = N.rush if st == "tell_swing" else N.glide; glide = move_toward(glide, clampf((to - cx) * 1.5, -most, most), most * 3.0 * dt); cx += glide * dt
var glide := 0.0; var pulled := 0.0
func _idle(l: Limb, dt: float) -> void:
	if l.pose == "edge" or l.pose == "side": _pose(l, "flat")
	var u := fight_t * 1.3 + l.i * 2.1; var to := Vector2(cx + l.side * 12.5, l.home.y) if l.i < 2 else Vector2(cx + 7.0 * sin(u * 0.5), fy + N.up + 1.4); if l.i < 2 and hands().size() == 1: to.x = clampf(pl.p.x + 6.0 * signf(l.p.x - pl.p.x), room.position.x + 5, room.end.x - 5)
	_fly(l, to + Vector2(sin(u) * 0.5, sin(u * 1.7) * 0.5), 14.0, dt)
## he is thrown off, up to where the rings are: no harm, a way up
func _toss(l: Limb) -> void: l.toss = 0.5; pl.ground = false; pl.v = Vector2(clampf(pl.v.x, -6, 6) + signf(cx - l.p.x) * 3.0, N.toss); pl.dash_ok = true; w.emit("toss", {"p": pl.p, "i": l.i})
func _spit() -> void:
	var o := face_at(); var k := int(n("rivets")); var to: float = (pl.p + pl.v * 0.35 - o).angle(); for i in k: var g: float = to + (i - (k - 1) * 0.5) * 0.22; bolts.append({"p": o, "pp": o, "v": Vector2.from_angle(g) * N.bolt, "mine": false, "t": 0.0})
	w.emit("spit", {"p": o})
func _drop() -> void:
	for i in needles.size(): var q = strings[i]; q.p = Vector2(needles[i].x, fy + N.string_y - (1.2 if i > 0 else 0.0)); q.on = true; q.cool = 0.0; q.f.x = N.string_t      # f is nobody's pull here: how long it stays
	w.emit("needle", {"p": Vector2(needles[0].x, fy), "xs": needles.map(func(q): return q.x)})
# --- the head on its rope: a pendulum from the ceiling
func _long(l: Limb) -> float: return room.size.y - l.half.y - 0.5
func _hang(l: Limb, dt: float, to: float) -> void: var r := _long(l); var at := Vector2(cx + sin(to) * r, room.end.y - cos(to) * r); _fly(l, at, 30.0, dt)
func _swing(l: Limb, dt: float) -> void:
	var r := _long(l); av -= N.swing_g / r * sin(a) * dt * (0.55 if stolen else 1.0); a += av * dt; l.p = Vector2(cx + sin(a) * r, room.end.y - cos(a) * r); if absf(av) * r > N.swing_hit: _harm(l, "swing", 0.35)
	if absf(a) > N.swing_a * 0.6 and signf(a) == signf(av) and absf(av) * r < 2.0:      # the end of a pass
		left -= 1; av = 0.0; a = signf(a) * N.swing_a; if left > 0: w.emit("swoop", {"p": l.p, "i": 2}); return
		w.emit("crash", {"p": l.p + Vector2(signf(a) * l.half.x, 0), "d": signf(a), "i": 2}); l.limp = true; l.down = false; l.v = Vector2(-signf(a) * 2.0, 0); go("stuck", 2); hold = n("crash")
# --- what lies, falls and hangs
func _body(l: Limb, dt: float) -> void:
	if l.limp and l.out:
		l.v.y -= T.GRAV * dt; l.p += l.v * dt; var lo := fy + l.half.y; if l.p.x != _in(l.p.x, l): l.p.x = _in(l.p.x, l); l.v.x *= -0.3
		if l.p.y <= lo:
			l.p.y = lo; if not l.down: l.down = true; w.emit("thump", {"p": Vector2(l.p.x, fy), "i": l.i, "speed": -l.v.y})
			l.v.y = 0; l.v.x = move_toward(l.v.x, 0, 30 * dt)
	else: l.v = (l.p - l.pp) / dt
	l.ring.wrist = (on or guest) and not l.cut and l.out and (st in ["tell_sweep", "sweep", "tell_swing", "swing"] and l == cur or st in ["tell_clap", "clap"] and l.i < 2)      # it opens as he draws back: whoever takes it is carried
	l.ring.on = (on or guest and l.ring.wrist) and not l.cut and l.out and hp > 0 and st != "roar"; l.ring.p = Vector2(l.p.x, l.high() + 3.4); l.ring.v = l.v; l.ring.f = Vector2.ZERO; _tops(l)
func _tops(l: Limb) -> void:
	var r := Rect2(l.p.x - l.half.x + 0.15, l.high() - 0.3, l.half.x * 2 - 0.3, 0.3); l.top.d = r.position - l.top.r.position if l.top.on else Vector2.ZERO; l.top.r = r; l.top.on = l.out and l.toss <= 0 and l.pose != "edge" and (on or guest or l.cut) and st != "roar"
func _loose(dt: float) -> void:
	for q in strings: if q.on: q.f.x -= dt; if q.f.x <= 0: q.on = false; w.emit("string_gone", {"p": q.p})
	for i in range(waves.size() - 1, -1, -1):
		var q = waves[i]; q.px = q.x; q.x += q.d * n("wave") * dt; if q.x < room.position.x or q.x > room.end.x: waves.remove_at(i); continue
		if absf(pl.p.x - q.x) < 0.45 and pl.p.y - T.HY < q.y + N.wave_h: pl.hurt(Vector2(q.x, 0), "wave")
	for i in range(bolts.size() - 1, -1, -1):
		if i >= bolts.size(): continue
		var b = bolts[i]; b.t += dt; b.pp = b.p; b.p += b.v * dt
		if b.mine:
			b.v = (face_at() - b.p).normalized() * N.back; if b.p.distance_to(face_at()) < 1.2: bolts.remove_at(i); damage(cur, N.bolt_dmg, "bolt", b.p, true, b.v.normalized(), {}); shove(N.bolt_stg)
			continue
		if pl.body().grow(0.12).has_point(b.p) and pl.hurt(b.p, "bolt"): bolts.remove_at(i); continue
		if w.solid_at(b.p) or b.t > 6: w.emit("fizz", {"p": b.p}); bolts.remove_at(i)
