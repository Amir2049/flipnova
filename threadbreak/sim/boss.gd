extends RefCounted
# THE STAMPEDE: a beast on wheels, as wide as a truck. It always says what it is about to do, every place around it has its own answer, and he can hurt it all the time.
#   in front: the horns (PARRY them, or be gone)     behind: the tail (jump over it, or PARRY)     on its back too long: it shakes him off     far away: charge, stomp, bolts
#   its front is plated: light blows slip off there. From above, from behind or with a heavy blow they cut
#   life and BALANCE are two things: at 100 it falls over and lies open for a moment, then it is steadier for a while
#   2 (under 66 %)  it brakes and turns, spits bolts (HIT sends them back), horns and tail come one after the other          3 (under 33 %)  its wheels burn the floor
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd")
const Player := preload("res://sim/player.gd")
const K := preload("res://sim/attacks.gd")
const HP := 1450.0
const HW := 2.7
const H := 3.7
const N := {
	"think": [0.70, 0.55, 0.42], "tell_charge": [0.95, 0.8, 0.7], "tell_turn": 0.42, "tell_stomp": [0.75, 0.65, 0.55], "tell_bolt": [1.05, 0.9, 0.75],
	"charge": [17.0, 19.0, 21.0], "acc": 46.0, "crash": [1.2, 1.1, 1.0], "wave": [11.0, 12.5, 13.5], "wave_h": 1.0, "bolt": 9.5, "back": 27.0, "bolt_dmg": 22.0, "wall": 30.0, "fire": 2.6, "buck": 0.9, "walk": 3.4,
	"rage": [9.0, 9.0, 8.0], "calm": 1.1, "blow": 0.6, "crowd": 1.1, "home": [3.2, 2.6, 2.1], "high": 2.2, "lead": 0.45, "bolts": [2, 3, 4], "again_t": 9.0, "tell_shake": [1.15, 1.0, 0.9], "shake_r": 3.9,
	"tell_gore": [0.72, 0.62, 0.55], "gore": 0.14, "gore_w": 2.3, "gore_h": 4.0, "lunge": 9.0, "tell_tail": [0.70, 0.60, 0.54], "tail": 0.16, "tail_w": 3.3, "tail_h": 1.7, "again": 0.40, "near": 5.4,
	"full": 100.0, "down": 1.9, "tough": 7.0, "tough_k": 0.35, "steady": 2.5, "calms": 7.0, "reel": 0.85, "crash_stg": 25.0, "guard_stg": 25.0, "bolt_stg": 10.0, "trap_stg": 35.0, "trap_dmg": 8.0, "plate": 0.35 }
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
var rage := 0.0                 # weight of the blows it took on its feet: when it is full it shakes him off
var stg := 0.0                  # its balance: 100 = it falls
var stg_t := 9.0                # s since something shook it
var tough := 0.0                # it has just got up: hard to throw again
var shook_t := 9.0
var air_t := 0.0                 # how long he has not touched the floor, or as good as
var back_t := 0.0                # how long he has made himself at home behind it
var pair := false               # horns, then at once the tail
var falls := 0; var guards := 0; var trips := 0
var stolen := false             # its charge was taken from it, once each time

func setup(world: World, player: Player, seed_ := 7) -> void:
	w = world; pl = player; rng.seed = seed_; top = w.box(0, 1, 0, 1, "thin"); top.on = false; horn = w.anchor(0, 0, true); horn.on = false
	pl.targets = Callable(self, "targets"); pl.strike = Callable(self, "struck"); pl.on_guard = Callable(self, "guarded"); pl.on_steal = Callable(self, "robbed"); w.ties.b = self; reset()
## `ph`: the beast keeps its wounds, he starts again at the phase he had reached
func reset(ph := 0) -> void:
	var a := w.ARENA; x = a.end.x - 7.0; px = x; y = a.position.y; vx = 0; face = -1; hp = HP * [1.0, 0.659, 0.329][ph]; phase = ph; st = "sleep"; t = 0; on = false; waves.clear(); bolts.clear(); w.fires.clear(); top.on = false; horn.on = false; w.door(false); fight_t = 0; hitby = {}; rage = 0; back_t = 0; air_t = 0; shook_t = 9; stg = 0; stg_t = 9; tough = 0; pair = false; falls = 0; guards = 0; trips = 0; w.trap = {}; w.ties.reset(); stolen = false
	for s in w.solids: if s.kind == "thin" and s != top: s.on = true; s.t = 0
func wake() -> void: on = true; horn.on = true; w.door(true); _go("roar"); w.emit("roar", {"p": Vector2(x, y + 2)})
func _go(s: String) -> void: st = s; t = 0.0
func body() -> Rect2: return Rect2(x - HW, y, HW * 2, H)
func core() -> Rect2: return Rect2(x - face * 1.3 - 0.9, y + H - 0.3, 1.8, 0.9)
func open() -> bool: return st in ["crash", "stagger"]
func soft() -> bool: return open() or st == "reel"      # nothing protects its front now
## in front of the plates and below its brow?
func in_front(at: Vector2) -> bool: return (at.x - x) * face > HW - 0.5 and at.y < y + H - 0.2
func gore() -> Rect2: var a := x + face * (HW - 0.6); var b := x + face * (HW + N.gore_w); return Rect2(minf(a, b), y, absf(b - a), N.gore_h)
func tail() -> Rect2: var a := x - face * (HW - 0.4); var b := x - face * (HW + N.tail_w); return Rect2(minf(a, b), y, absf(b - a), N.tail_h)
func n(k: String) -> float: return N[k][phase]

func targets() -> Array:
	var out := []; var mv := Vector2(vx, 0)
	if on and hp > 0:
		if st != "charge" or not in_front(pl.p): out.append({"r": core(), "what": "core", "v": mv}); out.append({"r": body(), "what": "body", "v": mv})      # what runs at him with the horns first can be parried, not cut
	for b in bolts: if not b.mine: out.append({"r": Rect2(b.p - Vector2(0.35, 0.35), Vector2(0.7, 0.7)), "what": b, "v": b.v})
	return out
func struck(what, o: Dictionary, dir: Vector2, at: Vector2) -> void:
	if what is Dictionary:      # a blow that was meant sends it back; one of many only bursts it
		if o.fresh: _send_back(what)
		else: bolts.erase(what); w.emit("fizz", {"p": what.p})
		return
	var d: float = o.dmg; var s: float = o.stg
	if not soft() and in_front(pl.p) and not o.heavy:      # the plates in front: a light blow slips off, but not without a trace
		d *= N.plate; s *= N.plate; w.emit("clank", {"p": at, "d": dir, "dmg": d}); hp -= minf(d, maxf(0, hp - 1)); hitby["clank"] = hitby.get("clank", 0.0) + d; _shove(s); return
	d *= K.OPEN if open() else K.WEAK if what == "core" else 1.0
	d = minf(d, o.most)
	if not soft() and st != "charge": rage += N.blow * (2.0 if o.heavy else 1.0)
	damage(d, o.id, at, o.heavy or what == "core", dir, o)
	if hp <= 0 or not on: return
	if o.heavy and st == "tell_bolt": _reel("stop"); return      # a heavy blow while it aims: nothing comes out
	_shove(s)
	if rage >= n("rage") and st not in ["tell_shake", "roar", "stagger", "crash", "charge", "reel"]: _tired_of_him()
## over it or on it, near enough to be thrown off
func _on_it() -> bool: return not (pl.ground and pl.ground_s != top) and pl.p.distance_to(Vector2(x, y + H * 0.6)) < N.shake_r + 2.0
func _tired_of_him() -> void:
	if shook_t < N.again_t: return
	shook_t = 0; rage = 0; vx = 0; _go("tell_shake"); w.emit("tell", {"k": "shake", "p": Vector2(x, y + H), "face": face, "for": n("tell_shake")})
func _send_back(b: Dictionary) -> void: b.mine = true; b.v = (Vector2(x, y + 2.0) - b.p).normalized() * N.back; b.t = 0.0; w.emit("parry", {"p": b.p})
## its balance. Full: it falls over
func _shove(s: float) -> void:
	if st in ["stagger", "roar"] or hp <= 0: return
	stg_t = 0; stg = minf(N.full, stg + s * (N.tough_k if tough > 0 else 1.0))
	if stg >= N.full: stg = 0; rage = 0; falls += 1; pair = false; vx *= 0.3; _go("stagger"); w.emit("fall", {"p": Vector2(x, y + 1.5)}); w.ties.also("fall", Vector2(x, y + 2))
func _reel(why: String) -> void: vx = 0; pair = false; _go("reel"); w.emit("reel", {"p": Vector2(x + face * HW, y + 2), "why": why})
## its horns or its tail met his blade
func guarded(why: String) -> void:
	guards += 1; hitby["guard"] = hitby.get("guard", 0.0); if why == "charge": vx = -face * 6.0
	_reel(why); _shove(N.guard_stg)
## he hangs on its horn while it runs: it loses some of its speed to him
func robbed() -> bool:
	if st != "charge" or stolen or absf(vx) < 10.0 or hp <= 0: return false
	stolen = true; vx *= 0.8; return true
## a thread between it and something that does not give way has snapped
func yanked() -> void:
	if st in ["charge", "gore"]: _reel("thread"); _shove(N.trap_stg)
	else: _shove(N.trap_stg * 0.5)
## iron on its back, its own plate in its face: nothing protects it from that
func ironed(why: String, d: float, s: float, at: Vector2, dir: Vector2) -> void:
	if hp <= 0 or not on: return
	damage(d * (K.OPEN if open() else 1.0), why, at, true, dir); if hp <= 0 or st == "roar": return
	if why == "iron" and st in ["charge", "gore", "tell_gore", "tell_charge", "tell_tail", "tell_bolt"]: _reel("iron")
	_shove(s)
func damage(d: float, why: String, at: Vector2, heavy: bool, dir := Vector2.ZERO, o := {}) -> void:
	if hp <= 0 or not on: return
	if st == "roar": d *= 0.2
	hp -= d; hurt_t = 0.18; hitby[why] = hitby.get(why, 0.0) + d; w.emit("boss_hit", {"p": at, "dmg": d, "heavy": heavy, "why": why, "d": dir, "stop": o.get("stop", 0.0), "blow": not o.is_empty(), "power": o.get("power", 0.0)})
	if hp <= 0: hp = 0; on = false; _go("die"); waves.clear(); bolts.clear(); w.fires.clear(); w.ties.clear(); top.on = false; horn.on = false; w.emit("boss_die", {"p": Vector2(x, y + 2)}); return
	var ph := 2 if hp < HP * 0.33 else 1 if hp < HP * 0.66 else 0
	if ph > phase: phase = ph; vx = 0; bolts.clear(); rage = 0; stg = 0; pair = false; _go("roar"); w.emit("phase", {"n": ph, "p": Vector2(x, y + 2)}); _blow(false); var q = w.ties.thing(x - face * 1.5, y + H, "plate"); q.v = Vector2(-face * 6.0, 11.0)      # a plate comes off: something to use

func tick(dt: float) -> void:
	px = x; for q in waves: q.px = q.x
	for b in bolts: b.pp = b.p
	hurt_t = maxf(0, hurt_t - dt)
	if hp <= 0: t += dt; return
	if not on:
		if not pl.dead and pl.p.x > w.ARENA.position.x + 4.0 and pl.ground: wake()
		return
	t += dt; fight_t += dt; shook_t += dt; rage = maxf(0, rage + (0.0 if soft() or st in ["charge", "tell_shake", "roar"] else N.crowd if _on_it() else 0.0 if air_t > N.high else -N.calm) * dt); air_t = maxf(0, air_t + dt * (-3.0 if pl.ground and pl.ground_s != top else 1.0)); air_t = minf(air_t, N.high + 1.0); back_t = maxf(0, back_t + (dt if _behind() and pl.ground else -dt)); stg_t += dt; tough = maxf(0, tough - dt); if stg_t > N.steady: stg = maxf(0, stg - N.calms * dt)
	if rage >= n("rage") and st in ["think", "rest"] and _on_it(): _tired_of_him()
	var a := w.ARENA; var lo := a.position.x + HW; var hi := a.end.x - HW; var c := a.get_center().x
	vx += horn.f.x / w.ties.CAN.horn.mass * dt      # what threads pull at it
	match st:
		"roar": if t > 1.1: _go("think")
		"think":
			vx = move_toward(vx, 0, 40 * dt); if absf(pl.p.x - x) > 1.2 and t > 0.12 and not _behind(): face = signf(pl.p.x - x)      # who stands close behind it gets the tail, it need not turn
			if t > n("think") and pl.safe < 0.35: _choose()      # it has just hurt him: he gets a moment. (Its body does not stop him: tried, and unsteady hands got stuck in front of the horns)
		"walk":
			var d := pl.p.x - x; face = signf(d); vx = move_toward(vx, face * N.walk, 20 * dt); if t > 0.9 or absf(d) < 5: _go("think")
		"tell_charge": vx = move_toward(vx, -face * 1.6, 12 * dt); if t > n("tell_charge"): _go("charge"); stolen = false; next_fire = 0; w.emit("charge", {"p": Vector2(x, y)})
		"charge":
			vx = move_toward(vx, face * n("charge"), N.acc * dt)
			if phase == 2: next_fire -= absf(vx) * dt; if next_fire <= 0: next_fire = 1.3; w.fires.append({"x0": x - face * HW - 0.75, "x1": x - face * HW + 0.75, "y": y, "t": N.fire})
			if feint and (x - c) * face > -2.0: feint = false; _go("tell_turn"); w.emit("brake", {"p": Vector2(x, y)})
			elif (face > 0 and x >= hi) or (face < 0 and x <= lo):
				x = clampf(x, lo, hi); vx = 0; _go("crash"); w.emit("crash", {"p": Vector2(x + face * HW, y + 1.5)}); damage(N.wall, "crash", Vector2(x + face * HW, y + 1.5), true); w.ties.also("crash", Vector2(x + face * HW, y + 2)); _shove(N.crash_stg)
				if phase >= 1: for s in w.solids: if s.kind == "thin" and s != top and s.on and absf(s.r.get_center().x - x) < 7.0 and st in ["crash", "stagger"]: s.on = false; s.t = 6.0; w.emit("platform_gone", {"s": s})
		"tell_turn": vx = move_toward(vx, 0, 60 * dt); if t > N.tell_turn: face = signf(pl.p.x - x); _go("charge"); w.emit("charge", {"p": Vector2(x, y)})
		"tell_shake": if t > n("tell_shake"): _go("rest"); w.emit("shake", {"p": Vector2(x, y + H)}); _blow(true)
		"crash": if t > n("crash"): face = -face; _go("think")
		"stagger":
			vx = move_toward(vx, 0, 30 * dt)
			if t > N.down: tough = N.tough; _go("tell_shake" if absf(pl.p.x - x) < 5.0 else "think"); w.emit("up", {"p": Vector2(x, y + 2)}); if st == "tell_shake": w.emit("tell", {"k": "shake", "p": Vector2(x, y + H), "face": face, "for": n("tell_shake")})
		"reel": vx = move_toward(vx, 0, 26 * dt); if t > N.reel: _go("think")
		"tell_gore": vx = move_toward(vx, -face * 0.8, 10 * dt); if t > n("tell_gore"): _go("gore"); vx = face * N.lunge; w.emit("gore", {"p": Vector2(x + face * HW, y + 2), "d": Vector2(face, 0.5)})
		"gore":
			vx = move_toward(vx, 0, 30 * dt); if t < N.gore and gore().intersects(pl.body()): pl.hurt(Vector2(x, y), "gore")
			if t > N.gore + 0.12 and st == "gore":
				if pair and _behind(): pair = false; _go("tell_tail"); w.emit("tell", {"k": "tail", "p": Vector2(x, y + 2), "face": face, "for": n("tell_tail")})
				else: pair = false; _go("rest")
		"tell_tail": vx = move_toward(vx, 0, 30 * dt); if t > n("tell_tail"): _go("tail"); w.emit("tail", {"p": Vector2(x - face * HW, y + 1), "d": Vector2(-face, 0)})
		"tail":
			if t < N.tail and tail().intersects(pl.body()): pl.hurt(Vector2(x, y), "tail")
			if t > N.tail + 0.12 and st == "tail": _go("rest")
		"tell_stomp":
			if t > n("tell_stomp"):
				for d in [-1.0, 1.0]: waves.append({"x": x + d * HW, "px": x + d * HW, "d": d, "y": y, "go": 0.0})
				if phase == 2: for d in [-1.0, 1.0]: waves.append({"x": x + d * HW, "px": x + d * HW, "d": d, "y": y, "go": 0.75})
				_go("rest"); w.emit("stomp", {"p": Vector2(x, y)})
		"tell_bolt":
			if t > n("tell_bolt"):
				var k: int = N.bolts[phase]; var o: Vector2 = Vector2(x + face * 1.6, y + H + 0.3); var to: float = (pl.p + pl.v * minf(N.lead, pl.p.distance_to(o) / N.bolt) - o).angle()      # where he will be, not where he is
				for i in k: var g: float = to + (i - (k - 1) * 0.5) * 0.3; bolts.append({"p": o, "pp": o, "v": Vector2(cos(g), sin(g)) * N.bolt, "mine": false, "t": 0.0})
				_go("rest"); w.emit("spit", {"p": o})
		"rest": vx = move_toward(vx, 0, 30 * dt); if t > 0.55: _go("think")
	x = clampf(x + vx * dt, lo, hi); _trip(); _things(dt); _touch(dt)

## everything near its back is thrown off; with `hot` it hurts
func _blow(hot: bool) -> void:
	var c := Vector2(x, y + H * 0.6); var d := pl.p - c; if d.length() > N.shake_r + 1.6: return
	if hot: pl.hurt(c, "shake")
	else: pl.a = null; pl._off(); pl.zip_t = 0; pl.dash_ok = true; pl.v = Vector2((signf(d.x) if absf(d.x) > 0.3 else -face) * 13.0, 13.0); pl.ground = false; pl.safe = maxf(pl.safe, 0.5); pl._end(); pl.wind = -1
func _behind() -> bool: return (pl.p.x - x) * face < -1.2 and absf(pl.p.x - x) < N.near + 0.6 and pl.p.y < y + H + 0.6
## what suits where he is, seldom the same twice
func _choose() -> void:
	var d := absf(pl.p.x - x); var bag := []
	if _behind() and back_t > n("home"): bag = ["gore"]; back_t = 0.0      # he stood there too long: it comes round with the horns
	elif _behind(): bag = ["tail", "tail", "tail", "stomp"]
	elif d < N.near and pl.p.y < y + H + 1.2: bag = ["gore", "gore", "gore", "stomp", "charge"]
	elif air_t > N.high: bag = ["bolt", "bolt", "bolt", "bolt", "charge"]      # who never comes down gets what flies
	else: bag = ["charge", "charge", "stomp"]; if phase >= 1: bag += ["bolt", "bolt"]
	var k: String = bag[rng.randi() % bag.size()]; if k == last: k = bag[rng.randi() % bag.size()]
	last = k; if absf(pl.p.x - x) > 1.2 and k != "tail": face = signf(pl.p.x - x)
	pair = k == "gore" and phase >= 1 and rng.randf() < N.again
	if k == "charge":
		var room := (w.ARENA.end.x - HW - x) if face > 0 else (x - w.ARENA.position.x - HW)
		if room < 8.0: face = -face      # no run-up: the other way
		feint = phase >= 1 and rng.randf() < 0.45 and (w.ARENA.get_center().x - x) * face > 6
	_go("tell_" + k); w.emit("tell", {"k": k, "p": Vector2(x, y + 2), "face": face, "for": n("tell_" + k)})
## a thread low over the floor: whatever runs through it falls over its own feet
func _trip() -> void:
	if absf(vx) > 5.0 and st in ["charge", "gore"]:      # any thread across its way
		for l in w.ties.lines: if not l.a.boss and not l.b.boss and l.age > 0.1 and World.crosses(Rect2(x - HW, y, HW * 2, H - 0.4), l.a.p, l.b.p): _fell(Vector2(x + face * HW, y + 0.6)); w.ties.torn(l); return
	if w.trap.is_empty() or absf(vx) < 5.0 or st not in ["charge", "gore"] or (w.trap.x - x) * signf(vx) > HW or (w.trap.x - x) * signf(vx) < 0: return
	var at := Vector2(w.trap.x, w.trap.y); w.trap = {}; if w.ties.carry and w.ties.carry.kind == "peg": w.ties.carry = null
	_fell(at)
func _fell(at: Vector2) -> void:
	trips += 1; w.ties.link("trip", at); w.emit("trip", {"p": at, "d": Vector2(signf(vx), 0)}); pl._feed("trap"); vx *= 0.45; damage(N.trap_dmg, "trap", at, true); if hp <= 0 or st == "roar": return
	_reel("trap"); vx = face * 7.0; _shove(N.trap_stg)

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
		if b.mine and body().grow(0.2).has_point(b.p): bolts.remove_at(i); damage(N.bolt_dmg, "bolt", b.p, true, b.v.normalized()); _shove(N.bolt_stg); continue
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
	if st == "charge" and absf(vx) > 6 and pl.a != horn and body().grow(-0.25).intersects(pl.body()) and pl.p.y < y + H - 0.1: pl.hurt(Vector2(x, y), "charge")
