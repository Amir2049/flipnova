extends RefCounted
# THE STAMPEDE: a beast on wheels, as wide as a truck. It always says what it is about to do, and he can hurt it all the time: a crash into the wall only makes it easier.
#   1  charge, stomp                       2 (under 66 %)  it brakes and turns, it spits bolts (HIT sends them back), its horn can be threaded
#   3 (under 33 %)  its wheels burn the floor: stay on the thread
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd")
const Player := preload("res://sim/player.gd")
const HP := 660.0
const HW := 2.7
const H := 3.7
const N := {
	"think": [0.75, 0.6, 0.45], "tell_charge": [0.95, 0.8, 0.7], "tell_turn": 0.42, "tell_stomp": [0.75, 0.65, 0.55], "tell_bolt": [0.8, 0.7, 0.6],
	"charge": [17.0, 19.0, 21.0], "acc": 46.0, "crash": [1.9, 1.7, 1.5], "wave": [11.0, 12.5, 13.5], "wave_h": 1.0, "bolt": 9.5, "back": 27.0, "bolt_dmg": 16.0, "open": 1.7, "armour": 0.12, "wall": 34.0, "fire": 2.6, "buck": 0.7, "walk": 3.4,
	"rage": [3.0, 3.0, 2.0], "calm": 0.55, "tell_shake": [0.55, 0.48, 0.42], "shake_r": 3.4 }
var w: World
var pl: Player
var rng := RandomNumberGenerator.new()
var x := 0.0
var px := 0.0
var y := 0.0
var vx := 0.0
var face := -1.0
var hp := HP
var phase := 0
var st := "sleep"
var t := 0.0
var on := false
var last := ""
var feint := false
var ride := 0.0
var top: World.Solid
var horn: World.Anchor
var waves := []                 # {x, d, y, px}
var bolts := []                 # {p, v, mine, t, pp}
var next_fire := 0.0
var fight_t := 0.0
var hitby := {}                 # what hurt it: slash, bolt, crash
var hurt_t := 0.0
var rage := 0.0                 # blows it took while it was not dazed: at three it shakes him off

func setup(world: World, player: Player, seed_ := 7) -> void:
	w = world; pl = player; rng.seed = seed_; top = w.box(0, 1, 0, 1, "thin"); top.on = false; horn = w.anchor(0, 0, true); horn.on = false
	pl.targets = Callable(self, "targets"); pl.strike = Callable(self, "struck"); reset()
func reset() -> void:
	var a := w.ARENA; x = a.end.x - 7.0; px = x; y = a.position.y; vx = 0; face = -1; hp = HP; phase = 0; st = "sleep"; t = 0; on = false; waves.clear(); bolts.clear(); w.fires.clear(); top.on = false; horn.on = false; w.door(false); fight_t = 0; hitby = {}; rage = 0
	for s in w.solids: if s.kind == "thin" and s != top: s.on = true; s.t = 0
func wake() -> void: on = true; w.door(true); _go("roar"); w.emit("roar", {"p": Vector2(x, y + 2)})
func _go(s: String) -> void: st = s; t = 0.0
func body() -> Rect2: return Rect2(x - HW, y, HW * 2, H)
func core() -> Rect2: return Rect2(x - face * 1.3 - 0.9, y + H - 0.3, 1.8, 0.9)
func open() -> bool: return st == "crash"
func n(k: String) -> float: return N[k][phase]

func targets() -> Array:
	var out := []
	if on and hp > 0: out.append({"r": core(), "what": "core"}); out.append({"r": body(), "what": "body"})
	for b in bolts: if not b.mine: out.append({"r": Rect2(b.p - Vector2(0.35, 0.35), Vector2(0.7, 0.7)), "what": b})
	return out
func struck(what, dmg: float, dir: Vector2, heavy: bool, at: Vector2) -> void:
	if what is Dictionary:      # a bolt goes home
		what.mine = true; var to: Vector2 = (Vector2(x, y + 2.0) - what.p).normalized(); what.v = to * N.back; what.t = 0.0; w.emit("parry", {"p": what.p}); return
	if pl.lit <= 0 and not open(): dmg *= N.armour; w.emit("clank", {"p": at, "d": dir, "dmg": dmg}); hp -= minf(dmg, maxf(0, hp - 1)); hitby["clank"] = hitby.get("clank", 0.0) + dmg; return      # from the floor the blade slips off
	if what == "core": dmg *= 1.5
	if open(): dmg *= N.open
	elif st != "charge":
		rage += 1.0
		if rage >= n("rage") and st not in ["tell_shake", "roar"]: rage = 0; _go("tell_shake"); vx = 0; w.emit("tell", {"k": "shake", "p": Vector2(x, y + H), "face": face, "for": n("tell_shake")})
	damage(dmg, "slash", at, heavy or what == "core", dir)
func damage(d: float, why: String, at: Vector2, heavy: bool, dir := Vector2.ZERO) -> void:
	if hp <= 0 or not on: return
	if st == "roar": d *= 0.2
	hp -= d; hurt_t = 0.18; hitby[why] = hitby.get(why, 0.0) + d; w.emit("boss_hit", {"p": at, "dmg": d, "heavy": heavy, "why": why, "d": dir})
	if hp <= 0: hp = 0; on = false; _go("die"); waves.clear(); bolts.clear(); w.fires.clear(); top.on = false; horn.on = false; w.emit("boss_die", {"p": Vector2(x, y + 2)}); return
	var ph := 2 if hp < HP * 0.33 else 1 if hp < HP * 0.66 else 0
	if ph > phase: phase = ph; vx = 0; bolts.clear(); rage = 0; _go("roar"); w.emit("phase", {"n": ph, "p": Vector2(x, y + 2)}); horn.on = ph >= 1; _blow(false)

func tick(dt: float) -> void:
	px = x; for q in waves: q.px = q.x
	for b in bolts: b.pp = b.p
	hurt_t = maxf(0, hurt_t - dt)
	if hp <= 0: t += dt; return
	if not on:
		if not pl.dead and pl.p.x > w.ARENA.position.x + 4.0 and pl.ground: wake()
		return
	t += dt; fight_t += dt; rage = maxf(0, rage - N.calm * dt); var a := w.ARENA; var lo := a.position.x + HW; var hi := a.end.x - HW; var c := a.get_center().x
	match st:
		"roar": if t > 1.1: _go("think")
		"think":
			vx = move_toward(vx, 0, 40 * dt); if absf(pl.p.x - x) > 1.2 and t > 0.12: face = signf(pl.p.x - x)
			if t > n("think"): _choose()
		"walk":
			var d := pl.p.x - x; face = signf(d); vx = move_toward(vx, face * N.walk, 20 * dt); if t > 0.9 or absf(d) < 5: _go("think")
		"tell_charge": vx = move_toward(vx, -face * 1.6, 12 * dt); if t > n("tell_charge"): _go("charge"); next_fire = 0; w.emit("charge", {"p": Vector2(x, y)})
		"charge":
			vx = move_toward(vx, face * n("charge"), N.acc * dt)
			if phase == 2: next_fire -= absf(vx) * dt; if next_fire <= 0: next_fire = 1.3; w.fires.append({"x0": x - face * HW - 0.75, "x1": x - face * HW + 0.75, "y": y, "t": N.fire})
			if feint and (x - c) * face > -2.0: feint = false; _go("tell_turn"); w.emit("brake", {"p": Vector2(x, y)})
			elif (face > 0 and x >= hi) or (face < 0 and x <= lo):
				x = clampf(x, lo, hi); vx = 0; _go("crash"); w.emit("crash", {"p": Vector2(x + face * HW, y + 1.5)}); damage(N.wall, "crash", Vector2(x + face * HW, y + 1.5), true)
				if phase >= 1: for s in w.solids: if s.kind == "thin" and s != top and s.on and absf(s.r.get_center().x - x) < 7.0 and st == "crash": s.on = false; s.t = 6.0; w.emit("platform_gone", {"s": s})
		"tell_turn": vx = move_toward(vx, 0, 60 * dt); if t > N.tell_turn: face = signf(pl.p.x - x); _go("charge"); w.emit("charge", {"p": Vector2(x, y)})
		"tell_shake": if t > n("tell_shake"): _go("rest"); w.emit("shake", {"p": Vector2(x, y + H)}); _blow(true)
		"crash": if t > n("crash"): face = -face; _go("think")
		"tell_stomp":
			if t > n("tell_stomp"):
				for d in [-1.0, 1.0]: waves.append({"x": x + d * HW, "px": x + d * HW, "d": d, "y": y, "go": 0.0})
				if phase == 2: for d in [-1.0, 1.0]: waves.append({"x": x + d * HW, "px": x + d * HW, "d": d, "y": y, "go": 0.75})
				_go("rest"); w.emit("stomp", {"p": Vector2(x, y)})
		"tell_bolt":
			if t > n("tell_bolt"):
				var k := 3 if phase == 1 else 5; var o: Vector2 = Vector2(x + face * 1.6, y + H + 0.3); var to: float = (pl.p - o).angle()
				for i in k: var g: float = to + (i - (k - 1) * 0.5) * 0.3; bolts.append({"p": o, "pp": o, "v": Vector2(cos(g), sin(g)) * N.bolt, "mine": false, "t": 0.0})
				_go("rest"); w.emit("spit", {"p": o})
		"rest": vx = move_toward(vx, 0, 30 * dt); if t > 0.55: _go("think")
	x = clampf(x + vx * dt, lo, hi); _things(dt); _touch(dt)

## everything near its back is thrown off; with `hot` it hurts
func _blow(hot: bool) -> void:
	var c := Vector2(x, y + H * 0.6); var d := pl.p - c; if d.length() > N.shake_r + 1.6: return
	if hot: pl.hurt(c, "shake")
	else: pl.a = null; pl.zip_t = 0; pl.dash_ok = true; pl.v = Vector2((signf(d.x) if absf(d.x) > 0.3 else -face) * 13.0, 13.0); pl.ground = false; pl.safe = maxf(pl.safe, 0.5); pl.air_n = 0
func _choose() -> void:
	var bag := ["charge", "charge", "stomp"]; if phase >= 1: bag += ["bolt", "bolt"]
	if absf(pl.p.x - x) < 6.0 and pl.p.y < y + 5: bag += ["stomp"]
	var k: String = bag[rng.randi() % bag.size()]; if k == last: k = bag[rng.randi() % bag.size()]
	last = k; if absf(pl.p.x - x) > 1.2: face = signf(pl.p.x - x)
	if k == "charge":
		var room := (w.ARENA.end.x - HW - x) if face > 0 else (x - w.ARENA.position.x - HW)
		if room < 8.0: face = -face      # no run-up: the other way
		feint = phase >= 1 and rng.randf() < 0.45 and (w.ARENA.get_center().x - x) * face > 6
	_go("tell_" + k); w.emit("tell", {"k": k, "p": Vector2(x, y + 2), "face": face, "for": n("tell_" + k)})

func _things(dt: float) -> void:
	var a := w.ARENA
	for i in range(waves.size() - 1, -1, -1):
		var q = waves[i]; if q.go > 0: q.go -= dt; q.x = x + q.d * HW; q.px = q.x; continue
		q.x += q.d * n("wave") * dt
		if q.x < a.position.x or q.x > a.end.x: waves.remove_at(i); continue
		if absf(pl.p.x - q.x) < 0.45 and pl.p.y - T.HY < q.y + N.wave_h: pl.hurt(Vector2(q.x, 0), "wave")
	for i in range(bolts.size() - 1, -1, -1):
		if i >= bolts.size(): continue      # a bolt that came home can have begun a new phase, and that clears them all
		var b = bolts[i]; b.t += dt
		if b.mine and on: b.v = b.v.lerp((Vector2(x, y + 2.0) - b.p).normalized() * N.back, minf(1, 8 * dt))
		b.p += b.v * dt
		if b.mine and body().grow(0.2).has_point(b.p): bolts.remove_at(i); damage(N.bolt_dmg, "bolt", b.p, true, b.v.normalized()); continue
		if not b.mine and pl.body().grow(0.12).has_point(b.p) and pl.hurt(b.p, "bolt"): bolts.remove_at(i); continue
		if w.solid_at(b.p) or b.t > 6: w.emit("fizz", {"p": b.p}); bolts.remove_at(i)
## where they meet: its back is a floor that throws him off, its front hurts when it runs
func _touch(dt: float) -> void:
	if hp <= 0: return
	horn.p = Vector2(x + face * 2.3, y + H + 0.9); horn.v = Vector2(vx, 0)
	top.on = not pl.dead; top.r = Rect2(x - HW + 0.2, y + H - 0.4, HW * 2 - 0.4, 0.4)
	if pl.ground and pl.ground_s == top:
		pl.p.x += vx * dt; ride += dt
		if ride > N.buck: ride = 0; pl.v = Vector2(-face * 6.0, 17.0); pl.ground = false; pl.dash_ok = true; w.emit("buck", {"p": pl.p})
	else: ride = 0
	if st == "charge" and absf(vx) > 6 and pl.a != horn and body().grow(-0.25).intersects(pl.body()) and pl.p.y < y + H - 0.1: pl.hurt(Vector2(x, 0), "charge")
