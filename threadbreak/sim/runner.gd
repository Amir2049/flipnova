extends RefCounted
# A RACER MADE OF RULES: runs any way that track.gd makes, by looking only at what is near him, and presses the same buttons as a thumb. He is the rival when nobody is there, and the proof that a way can be done.
const T := preload("res://sim/tune.gd"); const Hands := preload("res://sim/hands.gd")
var w; var pl; var hands: Hands; var quick := 1.0      # quick: how often he uses the dash on the flat, 0..1
var hop := 0.0; var cd := 0.0; var hang := 0.0; var last := {}; var rng := RandomNumberGenerator.new(); var doze := 0.0; var dawdle := 0.0; var was := true
func setup(world, player, seed_: int, late := 0.0, miss := 0.0, quick_ := 1.0, dawdle_ := 0.0) -> void:
	w = world; pl = player; rng.seed = seed_; quick = quick_; dawdle = dawdle_
	if late > 0: hands = Hands.new(); hands.late = late; hands.miss = miss; hands.rng.seed = seed_ + 5
func input(dt: float) -> Dictionary:
	hop = maxf(0, hop - dt); cd = maxf(0, cd - dt); doze = maxf(0, doze - dt); var i := {"x": 0.0, "y": 0.0, "jump": false, "thread": false, "dash": false, "hit": false}
	if not pl.dead and pl.p.x < w.finish + 3: _go(i)
	if pl.ground and not was and dawdle > 0 and pl.p.x < w.finish: doze = rng.randf() * dawdle      # he looks before he runs on
	was = pl.ground; if doze > 0 and pl.ground: i.x = 0.0; i.dash = false
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i[k] and not last.get(k, false)
	last = i; return hands.pass_on(i, dt) if hands else i
func _go(i: Dictionary) -> void:
	var p: Vector2 = pl.p; var feet: float = p.y - T.HY; i.x = 1.0
	if pl.ground:
		hang = 0; var ahead: float = w.floor_under(p.x + pl.v.x * 0.07 + 0.5, feet + 0.6)
		if ahead < feet - 1.0 and cd <= 0 and not _drop(p, feet): hop = 0.3; cd = 0.4
		if w.solid_at(Vector2(p.x + 0.9, p.y - 0.3)) and not _gate(p, 0.9) and cd <= 0: hop = 0.3; cd = 0.45
		if pl.dash_cd <= 0 and (_gate(p, 4.0) or rng.randf() < quick * 0.03 and _flat(p, feet, 6.0)): i.dash = not last.get("dash", false)
		if pl.aim and pl.aim.foe: i.thread = true
		if pl.aim and pl.aim.zip and pl.aim.p.x - p.x < 5.5 and cd <= 0: hop = 0.3; cd = 0.5
	i.jump = hop > 0
	if pl.a:
		i.thread = true; hang += T.DT; var n: Vector2 = p - pl.a.p
		if pl.a.zip and pl.a.p.y > p.y: i.dash = not last.get("dash", false); return
		if n.x > 0 and atan2(n.x, -n.y) > 0.72 and pl.v.x > 2: i.thread = false
		elif hang > 2.6: hang = 1.6; i.dash = true      # hangs still: slingshot
	elif not pl.ground and pl.aim and not pl.aim.foe:
		hang = 0
		if pl.aim.p.x > p.x - 1.0 and pl.v.y < 6 and (pl.aim.zip or not _lands(p, feet)): i.thread = true
	elif not pl.ground and pl.v.y < -8 and pl.dash_ok and w.floor_under(p.x + 0.4, feet + 0.4) < feet - 8 and w.floor_under(p.x + 3.0, feet + 1.4) > feet - 2: i.dash = true; i.y = 0.6      # just short of the edge
func _gate(p: Vector2, l: float) -> bool:
	for s in w.solids: if s.kind == "gate" and s.on and s.r.position.x > p.x and s.r.position.x - p.x < l and s.r.has_point(Vector2(s.r.get_center().x, p.y)): return true
	return false
func _drop(p: Vector2, feet: float) -> bool: return w.floor_under(p.x + 4.5, feet + 0.2) > feet - 13.0 and w.floor_under(p.x + 4.5, feet + 0.2) < feet - 2.2      # a step down: just run off it
func _flat(p: Vector2, feet: float, l: float) -> bool: return absf(w.floor_under(p.x + l, feet + 0.3) - feet) < 0.1 and absf(w.floor_under(p.x + l * 0.5, feet + 0.3) - feet) < 0.1
## will he come down on something soon if he does nothing?
func _lands(p: Vector2, feet: float) -> bool:
	var q := p; var v: Vector2 = pl.v
	for k in 14:
		var f: float = w.floor_under(q.x + v.x * 0.05, q.y - T.HY + 0.3); q += v * 0.05; v.y -= T.GRAV * 1.1 * 0.05
		if f > -90 and q.y - T.HY <= f + 0.1 and f > feet - 3.4 and q.x - p.x < 7.0: return true
	return false
