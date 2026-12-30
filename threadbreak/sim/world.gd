extends RefCounted
# The place: solids (boxes), anchors, gates, checkpoints. Render-free. Everything that happens is put on `events`; the picture and the sounds only read it.
const T := preload("res://sim/tune.gd")
const Journey := preload("res://sim/journey.gd"); const Ties := preload("res://sim/ties.gd"); const Gear := preload("res://sim/gear.gd"); const Puppets := preload("res://sim/puppets.gd"); const Stage := preload("res://sim/stage.gd"); const Director := preload("res://sim/director.gd"); const Stays := preload("res://sim/stays.gd"); const Strong := preload("res://sim/strong.gd"); const Stars := preload("res://sim/sky.gd"); const Props := preload("res://sim/props.gd")
class Solid:
	var r: Rect2; var kind := "solid"; var on := true; var v := Vector2.ZERO; var id := 0; var hp := 0; var shake := 0.0; var t := 0.0; var d := Vector2.ZERO; var pad := 0.0; var slick := false; var deck := false; var hid := false      # d: how far it moved in the last step; pad: a pincushion, it throws him up; slick: too smooth to climb, only to kick off; deck: the top of something that lies about
class Anchor:
	var p: Vector2; var v := Vector2.ZERO; var on := true; var id := 0; var boss := false; var cool := 0.0; var zip := false; var foe := false; var kind := "ring"; var tie := false; var thing = null; var f := Vector2.ZERO; var wind := 0.0; var wrist := false; var run := 0; var part := ""      # part: a loose part of the beast; tie: only for tying, never for swinging; wrist: open now: whoever catches it is carried and thrown (run: which of its runs this is); f: what threads pull at it now; wind: a winch, m/s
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
var ARENA := Rect2(172, 4, 46, 17); var king := false      # king: the hall of THE PUPPET KING, higher, with two rows of rings (before build)
var ties := Ties.new()          # threads between two things, and the things (sim/ties.gd)
var puppets := Puppets.new(); var foe = null; var ease := 1      # his small ones; the boss; how hard he wants it: 0 CALM, 1 FAIR, 2 FIERCE
var stays := Stays.new()         # his ropes on the way (sim/stays.gd)
var strong: Strong = null       # the two strong ones before the king (sim/strong.gd)
var stage: Stage = null; var director := Director.new()      # what moves on the way (sim/stage.gd); who may strike now (sim/director.gd)
var props: Props = null        # the things of his plays (sim/props.gd): ball, kegs, ship, wind, cannons
var sky: Stars = null; var air := 0.0      # the stolen sky (sim/sky.gd); m/s of the air itself: over the back of the whale it goes with him
var gear: Gear = null           # the great gear of the hall
## what is switched off, to compare one version with another (--off=parts,over ... or tests): parts finish over gear unbound bank ties rail adapt
var off := {}
func has(what: String) -> bool: return not off.has(what)
func _init() -> void: ties.w = self; puppets.w = self; director.w = self; stays.w = self
func may(who, kind: String, zone := Rect2()) -> bool: return director.take(who, kind, zone)

func emit(type: String, d := {}) -> void: d["type"] = type; d["t"] = time; events.append(d)
func box(x0: float, x1: float, y0: float, y1: float, kind := "solid") -> Solid:
	var s := Solid.new(); s.r = Rect2(x0, y0, x1 - x0, y1 - y0); s.kind = kind; s.id = solids.size(); solids.append(s); return s
func anchor(x: float, y: float, b := false) -> Anchor:
	var a := loose_anchor(Vector2(x, y)); a.boss = b; if b: a.kind = "horn"
	anchors.append(a); return a
func loose_anchor(p: Vector2) -> Anchor: var a := Anchor.new(); a.p = p; a.id = anchors.size(); return a

## lesson: the same way in, as the first race of somebody new: it ends on the arena's floor, and no beast is there
func build(lesson := false) -> void:
	if lesson: _lesson()
	else:
		if king and has("plays"): props = Props.new(); props.w = self
		j = Journey.new(); j.w = self; j.build(); stage = Stage.new(); stage.w = self; stage.build(); if king: ARENA.position.x += Stage.SHIFT
	_arena(); if j: j.again(0); stage.again(0, checks[0].x)
	if j and king: stays.build(); puppets.build(); strong = Strong.new(); strong.w = self; strong.build(); strong.again(checks[0].x); if has("hold"): puppets.rings()
## the other chapter: the way through the stars. No king, no journey, no arena
func build_fleet() -> void: sky = load("res://sim/fleet.gd").new(); sky.w = self; sky.build(); sky.again(0)
func build_duel() -> void: sky = load("res://sim/duel.gd").new(); sky.w = self; sky.build(); sky.again(0)
func build_sky() -> void: sky = Stars.new(); sky.w = self; sky.build(); sky.again(0)
func hall() -> int: return checks.size() - 1
## he starts again from place k
func again(k: int) -> void:
	if sky: director.clear(); sky.again(k); return
	director.clear(); if strong: strong.again(checks[k].x)
	puppets.again(checks[k].x)
	if props: props.again(checks[k].x)
	if j: j.again(k)
	stage.again(k, checks[k].x)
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
## the hall of the king: 30 m high. Rings in two rows: the lower one is reached from the floor, the upper one from the lower one or from a hand that throws him
const HIGH := [[180.0, 10.2], [188.0, 11.6], [196.0, 12.4], [204.0, 11.6], [212.0, 11.6], [220.0, 12.4], [228.0, 11.6], [236.0, 10.2], [184.0, 20.4], [193.5, 21.6], [203.0, 22.0], [213.0, 22.0], [222.5, 21.6], [232.0, 20.4]]
const BROAD := 72.0      # 3.1: it was 46 like the hall of the bull, and he filled it from wall to wall
func _court() -> void:
	ARENA.size = Vector2(BROAD, 30.0); x_end = ARENA.end.x + 18.0; var a := ARENA; box(a.position.x - 3, a.end.x + 3, -8, a.position.y); box(a.end.x, a.end.x + 3, a.position.y, a.end.y + 6); box(a.position.x - 3, a.end.x + 3, a.end.y, a.end.y + 6)
	var d := box(a.position.x - 3, a.position.x, a.position.y, a.end.y); d.kind = "door"; d.on = false
	var o := a.position.x - 172.0; for s in [[173.5, 177.5], [194.0, 198.0], [218.0, 222.0], [238.5, 242.5]]: box(o + s[0], o + s[1], a.position.y + 6.4, a.position.y + 6.8, "thin")
	if stage: stage.in_hall(o, a.position.y)
	for q in HIGH: anchor(o + q[0], a.position.y + q[1])
	for x in [184.0, 208.0, 232.0]: ties.thing(o + x, a.position.y + 10.2, "weight", a.position.y + 18.0)
	if j: ties.thing(o + 147.0, 8.0, "weight", 21.0)
func _arena() -> void:
	if king: _court(); return
	var a := ARENA; box(a.position.x - 3, a.end.x + 3, -8, a.position.y); box(a.end.x, a.end.x + 3, a.position.y, 30); box(a.position.x - 3, a.end.x + 3, a.end.y, 30)
	var d := box(a.position.x - 3, a.position.x, a.position.y, a.end.y); d.kind = "door"; d.on = false
	for s in [[173.5, 177.5], [212.5, 216.5]]: box(s[0], s[1], a.position.y + 6.4, a.position.y + 6.8, "thin")
	for q in [[180.0, 10.2], [187.5, 11.6], [195.0, 12.4], [202.5, 11.6], [210.0, 10.2]]: anchor(q[0], a.position.y + q[1])
	for x in [184.0, 206.0]: ties.thing(x, a.position.y + 10.2, "weight", a.end.y)      # iron on a chain, over its way
	for x in [173.2, 216.8]: ties.winch(x, a.position.y + 9.6)
	gear = Gear.new(); gear.w = self; gear.build()
	if j: ties.thing(147.0, 8.0, "weight", 21.0)      # one to try, where nobody is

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
	for s in solids: if s.on and s.kind != "thin" and crosses(s.r, a, b): return true
	return false
static func crosses(r: Rect2, a: Vector2, b: Vector2) -> bool:
	var d := b - a; var t0 := 0.0; var t1 := 1.0
	for i in 2:
		if absf(d[i]) < 1e-6:
			if a[i] < r.position[i] or a[i] > r.end[i]: return false
		else:
			var u := (r.position[i] - a[i]) / d[i]; var w := (r.end[i] - a[i]) / d[i]
			t0 = maxf(t0, minf(u, w)); t1 = minf(t1, maxf(u, w))
			if t0 > t1: return false
	return true
func tick(dt: float) -> void:
	time += dt; if j and me: j.tick(dt, me); stage.tick(dt, me); stays.tick(dt, me)
	if me: director.tick(dt)
	if sky and me: sky.tick(dt, me)
	if not trap.is_empty(): trap.t -= dt; if trap.t <= 0: emit("trap_gone", {"p": Vector2(trap.x, trap.y)}); trap = {}
	if props and me: props.tick(dt, me)
	puppets.tick(dt)
	if strong and me: strong.tick(dt, me)
	ties.tick(dt); if gear: gear.tick(dt)
	for a in anchors: a.cool = maxf(0.0, a.cool - dt)
	for i in range(fires.size() - 1, -1, -1): fires[i].t -= dt; if fires[i].t <= 0.0: fires.remove_at(i)
	for s in solids:
		if s.shake > 0.0: s.shake -= dt
		if s.kind == "thin" and not s.on and s.t > 0.0: s.t -= dt; if s.t <= 0.0: s.on = true; emit("platform_back", {"s": s})
