extends RefCounted
# TWO RUN, THE FIRST AT THE LINE WINS. Render-free. Lane 0 is played here; lane 1 is a runner made of rules or a friend far away, whose place comes over the net (then he is not worked out here at all).
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Track := preload("res://sim/track.gd"); const Runner := preload("res://sim/runner.gd")
const LEVELS := {"easy": [0.28, 0.08, 0.05, 0.45, 2.0, 10.0], "normal": [0.18, 0.04, 0.3, 0.2, 9.0, 8.0], "hard": [0.07, 0.0, 1.0, 0.0, 99.0, 0.0]}      # late, forgets, dashes, dawdles; so far ahead he looks round, so far behind he tries harder
const COUNT := 2.4; const AFTER := 3.0
class Lane:
	var w; var pl; var foe; var brain; var far := false; var time := -1.0; var falls := 0; var used := 0
var level := ""; var lanes: Array[Lane] = []; var t := -COUNT; var seed_ := 0; var winner := -1; var over := false; var over_t := 0.0; var hold := false
func setup(track: int, level_ := "normal", far := false) -> void:
	level = "" if far else level_; seed_ = track; lanes = []
	for k in 2:
		var l := Lane.new(); l.w = World.new(); _way(l.w, track)
		l.pl = Player.new(); l.pl.w = l.w; l.far = far and k == 1; l.foe = l.w.anchor(0, 0); l.foe.foe = true; l.foe.on = false; l.foe.cool = 2.0; l.pl.spawn(l.w.checks[0]); lanes.append(l)
	if not far and level != "": var q: Array = LEVELS[level]; lanes[1].brain = Runner.new(); lanes[1].brain.setup(lanes[1].w, lanes[1].pl, absi(track) * 3 + 1, q[0], q[1], q[2], q[3])
func _way(w, track: int) -> void:
	if track < 0: w.build(true)
	else: Track.make(w, track)
func idle() -> Dictionary: return {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}
func along(k: int) -> float: var l := lanes[k]; return clampf((l.pl.p.x + 6) / (l.w.finish + 6), 0, 1)
func tick(i: Dictionary, dt: float) -> void:
	if hold: return      # over the net: until both have built the way
	var before := t; t += dt
	if before < 0 and t >= 0: lanes[0].w.emit("go")
	if level != "": _mood()
	for k in 2:
		var l := lanes[k]; if l.far: l.w.tick(dt); continue
		var o := lanes[1 - k]; var j: Dictionary = i if k == 0 else (l.brain.input(dt) if l.brain and t >= 0 else idle())
		if t < 0 or l.time >= 0: j = idle()
		_foe(l, o, dt); _line(l); l.pl.tick(j, dt); l.w.tick(dt)
		if l.pl.dead and l.pl.dead_t > T.RETRY: l.falls += 1; l.pl.spawn(l.w.checks[l.pl.check]); l.pl.v.x = T.RUN * 0.8; l.w.emit("back", {"p": l.pl.p})
		if l.pl.ground: for c in l.w.checks.size(): if c > l.pl.check and l.pl.p.x > l.w.checks[c].x - 1.5 and absf(l.pl.p.y - T.HY - l.w.checks[c].y) < 1.0: l.pl.check = c
		if l.time < 0 and l.pl.p.x >= l.w.finish: arrive(k, t)
	for k in 2: for e in lanes[k].w.events: if e.type == "past" and not e.has("told"): e.told = true; if not lanes[1 - k].far: tug(1 - k)
	for g in lanes[0].w.solids.size():      # who comes to a gate first opens it for both
		var a = lanes[0].w.solids[g]; if a.kind != "gate": continue
		var b = lanes[1].w.solids[g]; if a.on != b.on: a.on = false; b.on = false
	if winner >= 0 and not over: over_t += dt; if over_t > AFTER or lanes[0].time >= 0 and lanes[1].time >= 0 and over_t > 1.6: over = true
func arrive(k: int, time: float) -> void:
	var l := lanes[k]; if l.time >= 0: return
	l.time = time; l.w.emit("finish", {"p": l.pl.p}); if winner < 0: winner = k
	elif time < lanes[winner].time: winner = k      # over the net the earlier one may be heard of later
func _line(l: Lane) -> void:      # how deep a fall is a fall: under the floors near him
	var c: int = l.pl.check; var low: float = l.w.checks[c].y; if c + 1 < l.w.checks.size(): low = minf(low, l.w.checks[c + 1].y)
	l.w.kill_y = low - 12.0
func _foe(l: Lane, o: Lane, _dt: float) -> void:
	var f = l.foe; var d: float = o.pl.p.x - l.pl.p.x; f.v = Vector2.ZERO; f.p = o.pl.p + Vector2(0, 0.2)
	f.on = t > 4.0 and not o.pl.dead and o.time < 0 and l.time < 0 and (d > 2.5 or l.pl.a == f) and f.p.distance_to(l.pl.p) < T.FOE_REACH
## he was used as an anchor: he loses some of his speed
func tug(k: int) -> void: var p = lanes[k].pl; if not p.dead and lanes[k].time < 0: p.v.x *= T.TUG; lanes[k].w.emit("tug", {"p": p.p})
## a rival worth racing is one who is near: he looks round when he is far ahead and tries harder when he is far behind. The hard one does neither.
func _mood() -> void:
	var q: Array = LEVELS[level]; var b = lanes[1].brain; var d: float = lanes[1].pl.p.x - lanes[0].pl.p.x; b.quick = q[2]; b.dawdle = q[3]; b.hands.late = q[0]; b.hands.miss = q[1]
	if level == "hard": return
	if seed_ < 0 and d > 7.0: b.doze = 0.3      # the first race: he shows how, and waits
	if d > q[4]: b.quick = 0.0; b.dawdle = q[3] + minf(1.0, (d - q[4]) * 0.06)
	elif d < -q[5]: b.quick = 0.7; b.dawdle = 0.0; b.hands.miss = 0.0; b.hands.late = q[0] * 0.4
