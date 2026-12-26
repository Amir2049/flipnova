extends RefCounted
# The place: solids (boxes), anchors, gates, checkpoints. Render-free. Everything that happens is put on `events`; the picture and the sounds only read it.
const T := preload("res://sim/tune.gd")
const Journey := preload("res://sim/journey.gd")
class Solid:
	var r: Rect2; var kind := "solid"; var on := true; var v := Vector2.ZERO; var id := 0; var hp := 0; var shake := 0.0; var t := 0.0; var d := Vector2.ZERO      # d: how far it moved in the last step
class Anchor:
	var p: Vector2; var v := Vector2.ZERO; var on := true; var id := 0; var boss := false; var cool := 0.0; var zip := false; var foe := false
var solids: Array[Solid] = []
var anchors: Array[Anchor] = []
var checks: Array[Vector2] = []
var hints := []                 # [x from, x to, key]
var events := []
var time := 0.0
var kill_y := -11.0
var pieces := []               # [x from, name]: what a generated way is made of
var fires := []                 # {x0,x1,y,t}
var trap := {}                 # {x,y,t}: a thread strung low over the floor, one at a time
var finish := INF; var x_end := 236.0; var arena := true      # a race: where it is won, how long the place is, whether the beast lives here
var step := T.STEP; var coyote := T.COYOTE      # how kind an edge is: the way in is kinder than the race
var j: Journey = null; var me = null      # the journey to the beast, and who is on it
const ARENA := Rect2(172, 4, 46, 17)

func emit(type: String, d := {}) -> void: d["type"] = type; d["t"] = time; events.append(d)
func box(x0: float, x1: float, y0: float, y1: float, kind := "solid") -> Solid:
	var s := Solid.new(); s.r = Rect2(x0, y0, x1 - x0, y1 - y0); s.kind = kind; s.id = solids.size(); solids.append(s); return s
func anchor(x: float, y: float, b := false) -> Anchor:
	var a := Anchor.new(); a.p = Vector2(x, y); a.boss = b; a.id = anchors.size(); anchors.append(a); return a

## lesson: the same way in, as the first race of somebody new: it ends on the arena's floor, and no beast is there
func build(lesson := false) -> void:
	if lesson: _lesson()
	else: j = Journey.new(); j.w = self; j.build()
	_arena(); if j: j.again(0)
func hall() -> int: return checks.size() - 1
## he starts again from place k
func again(k: int) -> void: if j: j.again(k)
func low(x: float) -> float: return j.low(x) if j else kill_y
func _lesson() -> void:
	# the way in: each piece asks for one thing, and nothing is explained that can be shown
	box(-16, -13, -8, 26); box(-13, 18, -8, 0); box(6, 9, 0, 1.3)                         # run, jump
	box(21, 35, -8, 0)                                                                      # a gap he can jump
	anchor(42.5, 9.0); box(50, 62, -8, 0)                                                   # one thread
	anchor(69, 9.4); anchor(81, 10.6); box(90, 104, -8, 2)                                  # two, without touching the ground
	box(95, 98.5, 2, 4.0); anchor(102.2, 16.5); box(104, 122, -8, 13)                       # up: thread + dash = slingshot
	var g := box(121, 122, 13, 19); g.kind = "gate"; g.hp = 1; box(118, 125, 19, 30)         # speed breaks it
	anchor(130, 21.5); anchor(141, 20.0); anchor(152, 18.0); anchor(163, 15.5)              # the long one
	box(122, 122.6, -8, 13)
	checks = [Vector2(-6, 0), Vector2(23, 0), Vector2(51.5, 0), Vector2(91.5, 2), Vector2(106, 13), Vector2(174.5, 4)]; arena = false; finish = 196.0
	hints = [[-13.0, 6.0, "move"], [6.0, 21.0, "jump"], [26.0, 50.0, "thread"], [55.0, 90.0, "again"], [91.0, 104.5, "zip"], [107.0, 121.0, "break"]]
func _arena() -> void:
	var a := ARENA; box(a.position.x - 3, a.end.x + 3, -8, a.position.y); box(a.end.x, a.end.x + 3, a.position.y, 30); box(a.position.x - 3, a.end.x + 3, a.end.y, 30)
	var d := box(a.position.x - 3, a.position.x, a.position.y, a.end.y); d.kind = "door"; d.on = false
	for s in [[173.5, 177.5], [212.5, 216.5]]: box(s[0], s[1], a.position.y + 6.4, a.position.y + 6.8, "thin")
	for q in [[180.0, 10.2], [187.5, 11.6], [195.0, 12.4], [202.5, 11.6], [210.0, 10.2]]: anchor(q[0], a.position.y + q[1])

func door(shut: bool) -> void:
	for s in solids: if s.kind == "door": s.on = shut
func solid_at(p: Vector2) -> bool:
	for s in solids: if s.on and s.kind != "thin" and s.r.has_point(p): return true
	return false
## the height of the floor under a point, or -99
func floor_under(x: float, y: float) -> float:
	var best := -99.0
	for s in solids: if s.on and x > s.r.position.x - 0.2 and x < s.r.end.x + 0.2 and s.r.end.y <= y + 0.1: best = maxf(best, s.r.end.y)
	return best
## does the straight line from a to b meet a solid?
func blocked(a: Vector2, b: Vector2) -> bool:
	for s in solids:
		if not s.on or s.kind == "thin": continue
		var d := b - a; var t0 := 0.0; var t1 := 1.0; var ok := true
		for i in 2:
			if absf(d[i]) < 1e-6:
				if a[i] < s.r.position[i] or a[i] > s.r.end[i]: ok = false; break
			else:
				var u := (s.r.position[i] - a[i]) / d[i]; var w := (s.r.end[i] - a[i]) / d[i]
				t0 = maxf(t0, minf(u, w)); t1 = minf(t1, maxf(u, w))
				if t0 > t1: ok = false; break
		if ok: return true
	return false
func tick(dt: float) -> void:
	time += dt; if j and me: j.tick(dt, me)
	if not trap.is_empty(): trap.t -= dt; if trap.t <= 0: emit("trap_gone", {"p": Vector2(trap.x, trap.y)}); trap = {}
	for a in anchors: a.cool = maxf(0.0, a.cool - dt)
	for i in range(fires.size() - 1, -1, -1): fires[i].t -= dt; if fires[i].t <= 0.0: fires.remove_at(i)
	for s in solids:
		if s.shake > 0.0: s.shake -= dt
		if s.kind == "thin" and not s.on and s.t > 0.0: s.t -= dt; if s.t <= 0.0: s.on = true; emit("platform_back", {"s": s})
