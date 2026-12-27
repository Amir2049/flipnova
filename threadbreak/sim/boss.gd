extends RefCounted
# THE STAMPEDE: a beast on wheels, as wide as a truck. It always says what it is about to do, every place around it has its own answer, and he can hurt it all the time.
#   in front: the horns (PARRY them, or be gone)     behind: the tail (jump over it, or PARRY)     on its back too long: it shakes him off     far away: charge, stomp, bolts
#   its front is plated: light blows slip off there. From above, from behind or with a heavy blow they cut
#   life and BALANCE are two things: at 100 it falls over and lies open for a moment, then it is steadier for a while
#   2 (under 66 %)  it brakes and turns, spits bolts (HIT sends them back), horns and tail come one after the other          3 (under 33 %)  its wheels burn the floor
const T := preload("res://sim/tune.gd")
const World := preload("res://sim/world.gd")
const Player := preload("res://sim/player.gd")
const K := preload("res://sim/attacks.gd"); const Parts := preload("res://sim/parts.gd")
const HP := 1750.0
const HW := 2.7
const H := 3.7
const N := {
	"think": [0.70, 0.55, 0.42], "tell_charge": [0.95, 0.8, 0.7], "tell_turn": 0.42, "tell_stomp": [0.75, 0.65, 0.55], "tell_bolt": [1.05, 0.9, 0.75],
	"charge": [17.0, 19.0, 21.0], "acc": 46.0, "crash": [1.2, 1.1, 1.0], "wave": [11.0, 12.5, 13.5], "wave_h": 1.0, "bolt": 9.5, "back": 27.0, "bolt_dmg": 22.0, "wall": 30.0, "fire": 2.6, "buck": 0.9, "walk": 3.4,
	"rage": [9.0, 9.0, 8.0], "calm": 1.1, "blow": 0.6, "crowd": 1.1, "home": [3.2, 2.6, 2.1], "high": 2.2, "lead": 0.45, "bolts": [2, 3, 4], "again_t": 9.0, "tell_shake": [1.15, 1.0, 0.9], "shake_r": 3.9,
	"tell_gore": [0.72, 0.62, 0.55], "gore": 0.14, "gore_w": 2.3, "gore_h": 4.0, "lunge": 9.0, "tell_tail": [0.70, 0.60, 0.54], "tail": 0.16, "tail_w": 3.3, "tail_h": 1.7, "again": 0.40, "near": 5.4,
	"full": 100.0, "wait": 0.5, "down": 1.9, "tough": 7.0, "tough_k": 0.35, "steady": 2.5, "calms": 7.0, "reel": 0.85, "crash_stg": 25.0, "guard_stg": 25.0, "bolt_stg": 10.0, "trap_stg": 35.0, "trap_dmg": 8.0, "plate": 0.35,
	# the overdrive charge, from the second phase on: what it takes to be said, how fast, what it costs it to miss, how much its engine can take while it winds up, how often
	"tell_over": [1.5, 1.45, 1.35], "over": 24.0, "over_acc": 70.0, "over_crash": 1.9, "over_wall": 1.6, "over_stg": 25.0, "choke": 40.0, "over_every": 17.0, "over_first": 5.0,
	# what it can no longer do without a part
	"short": 1.2, "lame": 0.80, "lame_acc": 0.5, "blunt_acc": 0.75, "bare": 1.45, "quick": 0.88, "fury": 0.06, "sour": 0.07, "steam_every": 4.6, "steam_tell": 0.8, "steam_t": 0.8, "steam_v": 17.0,
	# the blow he chooses while it lies there
	"finish": 55.0, "boost": 22.0, "boost_bank": 50.0 }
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
var parts := Parts.new(); var grips := {}      # what it is made of; what a thread can hold on to
var over := false; var over_cd := 0.0; var choke := 0.0      # the overdrive charge
var fin := false                # the last blow of this fall has been chosen
var steam_t := 0.0; var hot := false; var same := 0
var stolen := false             # its charge was taken from it, once each time

func setup(world: World, player: Player, seed_ := 7) -> void:
	w = world; pl = player; rng.seed = seed_; top = w.box(0, 1, 0, 1, "thin"); top.on = false; horn = w.anchor(0, 0, true); horn.on = false
	pl.targets = Callable(self, "targets"); pl.strike = Callable(self, "struck"); pl.on_guard = Callable(self, "guarded"); pl.on_steal = Callable(self, "robbed"); w.ties.b = self; parts.b = self; parts.w = w
	for k in Parts.HELD: var g := w.anchor(0, 0); g.on = false; g.kind = "part"; g.tie = true; g.part = k; grips[k] = g
	reset()
## `ph`: the beast keeps its wounds, he starts again at the phase he had reached
func reset(ph := 0) -> void:
	var a := w.ARENA; x = a.end.x - 7.0; px = x; y = a.position.y; vx = 0; face = -1; hp = HP * [1.0, 0.659, 0.329][ph]; phase = ph; st = "sleep"; t = 0; on = false; waves.clear(); bolts.clear(); w.fires.clear(); top.on = false; horn.on = false; w.door(false); fight_t = 0; hitby = {}; rage = 0; back_t = 0; air_t = 0; shook_t = 9; stg = 0; stg_t = 9; tough = 0; pair = false; falls = 0; guards = 0; trips = 0; w.trap = {}; w.ties.reset(); stolen = false; parts.reset(); over = false; over_cd = N.over_first; choke = 0; fin = false; steam_t = 0; hot = false; same = 0; for k in grips: grips[k].on = false
	if w.gear: w.gear.reset()
	for s in w.solids: if s.kind == "thin" and s != top and not s.deck: s.on = true; s.t = 0
func wake() -> void: on = true; horn.on = true; w.door(true); _go("roar"); w.emit("roar", {"p": Vector2(x, y + 2)})
func _go(s: String) -> void: st = s; t = 0.0
func body() -> Rect2: return Rect2(x - HW, y, HW * 2, H)
func core() -> Rect2: return Rect2(x - face * 1.3 - 0.9, y + H - 0.3, 1.8, 0.9)
## how long it lies there. While the last blow has not come it takes a little longer: from the floor up over the ring and down on it needs about 2 s
func down_for() -> float: return N.down + (N.wait if not fin and w.has("finish") else 0.0)
func open() -> bool: return st in ["crash", "stagger"]
func soft() -> bool: return open() or st == "reel"      # nothing protects its front now
## in front of the plates and below its brow?
func in_front(at: Vector2) -> bool: return (at.x - x) * face > HW - 0.5 and at.y < y + H - 0.2
func gore() -> Rect2: var a := x + face * (HW - 0.6); var b := x + face * (HW + (N.short if parts.off("horns") else N.gore_w)); return Rect2(minf(a, b), y, absf(b - a), N.gore_h)
func tail() -> Rect2: var a := x - face * (HW - 0.4); var b := x - face * (HW + N.tail_w); return Rect2(minf(a, b), y, absf(b - a), N.tail_h)
func n(k: String) -> float: return N[k][phase]
## where the overdrive charge will go: from its horns to the wall
func path() -> Rect2: var to := w.ARENA.end.x if face > 0 else w.ARENA.position.x; return Rect2(minf(x, to), y, absf(to - x), H)
## the column over its broken pipes
func steam() -> Rect2: return Rect2(x - face * 2.2 - 1.2, y + H * 0.6, 2.4, 6.0)
## how much it takes from him before it shakes him off: less with every part it has lost
func temper() -> float: return n("rage") * (1.0 - N.sour * parts.count())
func top_speed() -> float: return (N.over if over else n("charge")) * (N.lame if parts.off("wheel_b") else 1.0)
func acc() -> float: return (N.over_acc if over else N.acc) * (N.lame_acc if parts.off("wheel_b") else 1.0) * (N.blunt_acc if parts.off("wheel_f") else 1.0)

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
		d *= N.plate; s *= N.plate; w.emit("clank", {"p": at, "d": dir, "dmg": d}); hp -= minf(d, maxf(0, hp - 1)); hitby["clank"] = hitby.get("clank", 0.0) + d; parts.wear(parts.where(at), d, false); _shove(s); return
	d *= K.OPEN if open() else 1.0 if what != "core" else N.bare if parts.off("armour") else K.WEAK
	d = minf(d, o.most); var last_one := _finish(o) if st == "stagger" and not fin and w.has("finish") else ""; if last_one == "power": d += N.finish
	if not soft() and st != "charge": rage += N.blow * (2.0 if o.heavy else 1.0) * (1.0 + 0.7 * pl.dull if w.has("adapt") else 1.0)      # the same blow over and over: it has had enough of him sooner
	damage(d, o.id, at, o.heavy or what == "core", dir, o)
	if hp <= 0 or not on: return
	if last_one != "": w.emit("finish", {"k": last_one, "p": at}); pl.feat("finish"); w.ties.also(last_one, at)
	if last_one == "extract": parts.tear(parts.worst(), "finish")
	else: parts.wear("armour" if what == "core" else parts.where(at), d, o.heavy or o.id == "grapple" or soft())
	if o.id == "break": for k in parts.loose(): parts.tear(k, "break")
	if hp <= 0 or not on or st == "roar": return
	if st == "tell_over" and (what == "core" or (at.x - x) * face < 0.6):      # its engine is open while it winds up
		choke += d; if choke >= N.choke: over = false; pl.feat("stop"); w.emit("choke", {"p": Vector2(x - face * 1.3, y + H)}); w.ties.also("choke", at); parts.wear("pipes", 50.0, true); _reel("choke"); _shove(N.trap_stg); return
	if o.heavy and st == "tell_bolt": pl.feat("stop"); parts.wear("gun", 45.0, true); _reel("stop"); return      # a heavy blow while it aims: nothing comes out
	_shove(s)
	if rage >= temper() and st not in ["tell_shake", "roar", "stagger", "crash", "charge", "reel"]: _tired_of_him()
## which last blow this is: a heavy one wound up to the end or the slingshot = POWER, THREAD on the horn + HIT = EXTRACTION, DOWN + HIT after a long fall onto it = MOMENTUM. Anything else is an ordinary blow
func _finish(o: Dictionary) -> String:
	var k := "power" if o.id == "sling" or o.id in ["heavy", "break"] and o.power > 0.9 else "extract" if o.id == "grapple" and parts.worst() != "" else "momentum" if o.id == "bounce" and o.get("dive", 0.0) >= K.DIVE else ""
	if k != "": fin = true
	if k == "momentum": pl.boost = N.boost; pl.save_up(N.boost_bank, "finish")
	return k
## a part has come off: it costs it something
func lost(k: String, at: Vector2, why := "") -> void:
	if k in grips: grips[k].on = false
	damage(Parts.GONE_DMG, "part", at, true); if hp <= 0 or st == "roar": return
	if st not in ["stagger", "crash", "reel"] and why != "blow": over = false; _reel("part")      # taken off by skill it stops; knocked off it goes on
	_shove(Parts.GONE_STG)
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
	if stg >= N.full: stg = 0; rage = 0; falls += 1; pair = false; fin = false; over = false; vx *= 0.3; _go("stagger"); w.emit("fall", {"p": Vector2(x, y + 1.5)}); w.ties.also("fall", Vector2(x, y + 2))
func _reel(why: String) -> void: vx = 0; pair = false; _go("reel"); w.emit("reel", {"p": Vector2(x + face * HW, y + 2), "why": why})
## its horns or its tail met his blade
func guarded(why: String) -> void:
	guards += 1; hitby["guard"] = hitby.get("guard", 0.0); if why == "charge": vx = -face * 6.0
	_reel(why); if why != "tail": parts.wear("horns", 30.0, true); if hp <= 0 or st == "roar": return
	_shove(N.guard_stg + (N.over_stg if over else 0.0)); over = false
## he hangs on its horn while it runs: it loses some of its speed to him
func robbed() -> bool:
	if st != "charge" or stolen or absf(vx) < 10.0 or hp <= 0: return false
	stolen = true; vx *= 0.8; return true
## a thread between it and something that does not give way has snapped
func yanked() -> void:
	parts.wear("horns", 40.0, true); if hp <= 0 or st == "roar": return
	if st in ["charge", "gore"]: _reel("thread"); _shove(N.trap_stg + (N.over_stg if over else 0.0)); over = false
	else: _shove(N.trap_stg * 0.5)
## iron on its back, its own plate in its face: nothing protects it from that
func ironed(why: String, d: float, s: float, at: Vector2, dir: Vector2) -> void:
	if hp <= 0 or not on: return
	damage(d * (K.OPEN if open() else 1.0), why, at, true, dir); if hp <= 0 or st == "roar": return
	parts.wear(parts.where(at), d, true); if hp <= 0 or st == "roar": return
	if why == "iron" and st in ["charge", "gore", "tell_gore", "tell_charge", "tell_tail", "tell_bolt"]: _reel("iron")
	_shove(s)
func damage(d: float, why: String, at: Vector2, heavy: bool, dir := Vector2.ZERO, o := {}) -> void:
	if hp <= 0 or not on: return
	if st == "roar": d *= 0.2
	hp -= d; hurt_t = 0.18; hitby[why] = hitby.get(why, 0.0) + d; w.emit("boss_hit", {"p": at, "dmg": d, "heavy": heavy, "why": why, "d": dir, "stop": o.get("stop", 0.0), "blow": not o.is_empty(), "power": o.get("power", 0.0)})
	if hp <= 0: hp = 0; on = false; _go("die"); waves.clear(); bolts.clear(); w.fires.clear(); w.ties.clear(); top.on = false; horn.on = false; w.emit("boss_die", {"p": Vector2(x, y + 2)}); return
	var ph := 2 if hp < HP * 0.33 else 1 if hp < HP * 0.66 else 0
	if ph > phase: phase = ph; vx = 0; bolts.clear(); rage = 0; stg = 0; pair = false; over = false; _go("roar"); w.emit("phase", {"n": ph, "p": Vector2(x, y + 2)}); _blow(false); var q = w.ties.thing(x - face * 1.5, y + H, "plate"); q.v = Vector2(-face * 6.0, 11.0)      # a plate comes off: something to use

func tick(dt: float) -> void:
	px = x; for q in waves: q.px = q.x
	for b in bolts: b.pp = b.p
	hurt_t = maxf(0, hurt_t - dt)
	if hp <= 0: t += dt; return
	if not on:
		if not pl.dead and pl.p.x > w.ARENA.position.x + 4.0 and pl.ground: wake()
		return
	t += dt; fight_t += dt; shook_t += dt; over_cd = maxf(0, over_cd - dt); rage = maxf(0, rage + (0.0 if soft() or st in ["charge", "tell_shake", "roar"] else N.crowd if _on_it() else 0.0 if air_t > N.high else -N.calm) * dt); air_t = maxf(0, air_t + dt * (-3.0 if pl.ground and pl.ground_s != top else 1.0)); air_t = minf(air_t, N.high + 1.0); back_t = maxf(0, back_t + (dt if _behind() and pl.ground else -dt)); stg_t += dt; tough = maxf(0, tough - dt); if stg_t > N.steady: stg = maxf(0, stg - N.calms * dt)
	if rage >= temper() and st in ["think", "rest"] and _on_it(): _tired_of_him()
	elif parts.off("gun") and air_t > N.high and st in ["think", "rest"] and _on_it(): _tired_of_him()      # nothing left to spit at him: it gets rid of him itself
	var a := w.ARENA; var lo := a.position.x + HW; var hi := a.end.x - HW; var c := a.get_center().x
	var pull := horn.f.x; for k in grips: pull += grips[k].f.x
	vx += pull / w.ties.CAN.horn.mass * dt      # what threads pull at it
	match st:
		"roar": if t > 1.1: _go("think")
		"think":
			vx = move_toward(vx, 0, 40 * dt); if absf(pl.p.x - x) > 1.2 and t > 0.12 and not _behind(): face = signf(pl.p.x - x)      # who stands close behind it gets the tail, it need not turn
			if t > n("think") * (N.quick if parts.off("armour") else 1.0) * (1.0 - N.fury * parts.count()) and pl.safe < 0.35: _choose()      # it has just hurt him: he gets a moment. (Its body does not stop him: tried, and unsteady hands got stuck in front of the horns)
		"walk":
			var d := pl.p.x - x; face = signf(d); vx = move_toward(vx, face * N.walk, 20 * dt); if t > 0.9 or absf(d) < 5: _go("think")
		"tell_charge": vx = move_toward(vx, -face * 1.6, 12 * dt); if t > n("tell_charge"): _go("charge"); stolen = false; next_fire = 0; w.emit("charge", {"p": Vector2(x, y)})
		"tell_over": vx = move_toward(vx, -face * 1.2, 8 * dt); if t > n("tell_over"): _go("charge"); over = true; stolen = false; next_fire = 0; w.emit("charge", {"p": Vector2(x, y), "over": true})
		"charge":
			vx = move_toward(vx, face * top_speed(), acc() * dt)
			if phase == 2: next_fire -= absf(vx) * dt; if next_fire <= 0: next_fire = 1.3; w.fires.append({"x0": x - face * HW - 0.75, "x1": x - face * HW + 0.75, "y": y, "t": N.fire})
			if feint and (x - c) * face > -2.0: feint = false; _go("tell_turn"); w.emit("brake", {"p": Vector2(x, y)})
			elif (face > 0 and x >= hi) or (face < 0 and x <= lo):
				x = clampf(x, lo, hi); vx = 0; _go("crash"); w.emit("crash", {"p": Vector2(x + face * HW, y + 1.5)}); damage(N.wall * (N.over_wall if over else 1.0), "crash", Vector2(x + face * HW, y + 1.5), true); w.ties.also("crash", Vector2(x + face * HW, y + 2)); if st == "crash": parts.wear("horns", 14.0, false); _shove(N.crash_stg + (N.over_stg if over else 0.0))
				if phase >= 1: for s in w.solids: if s.kind == "thin" and s != top and not s.deck and s.on and absf(s.r.get_center().x - x) < 7.0 and st in ["crash", "stagger"]: s.on = false; s.t = 6.0; w.emit("platform_gone", {"s": s})
		"tell_turn": vx = move_toward(vx, 0, 60 * dt); if t > N.tell_turn: face = signf(pl.p.x - x); _go("charge"); w.emit("charge", {"p": Vector2(x, y)})
		"tell_shake": if t > n("tell_shake"): _go("rest"); w.emit("shake", {"p": Vector2(x, y + H)}); _blow(true)
		"crash": if t > (N.over_crash if over else n("crash")): over = false; face = -face; _go("think")
		"stagger":
			vx = move_toward(vx, 0, 30 * dt)
			if t > down_for(): tough = N.tough; _go("tell_shake" if absf(pl.p.x - x) < 5.0 else "think"); w.emit("up", {"p": Vector2(x, y + 2)}); if st == "tell_shake": w.emit("tell", {"k": "shake", "p": Vector2(x, y + H), "face": face, "for": n("tell_shake")})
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
	x = clampf(x + vx * dt, lo, hi); _trip(); _things(dt); _touch(dt); _steam(dt)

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
	if phase >= 1 and over_cd <= 0 and w.has("over"): _tell_over(); return      # wherever he is: who is near can break it off
	if parts.off("gun"): bag = bag.filter(func(q): return q != "bolt"); if bag.is_empty() or air_t > N.high: bag += ["stomp", "charge"]
	var k: String = bag[rng.randi() % bag.size()]; if k == last: k = bag[rng.randi() % bag.size()]
	if k == last and same >= 2: for q in bag: if q != last: k = q; break      # never four times the same
	same = same + 1 if k == last else 0
	last = k; if absf(pl.p.x - x) > 1.2 and k != "tail": face = signf(pl.p.x - x)
	pair = k == "gore" and phase >= 1 and rng.randf() < N.again
	if k == "charge":
		var room := (w.ARENA.end.x - HW - x) if face > 0 else (x - w.ARENA.position.x - HW)
		if room < 8.0: face = -face      # no run-up: the other way
		feint = phase >= 1 and not parts.off("wheel_f") and rng.randf() < 0.45 and (w.ARENA.get_center().x - x) * face > 6
	_go("tell_" + k); w.emit("tell", {"k": k, "p": Vector2(x, y + 2), "face": face, "for": n("tell_" + k)})
## the overdrive charge: it goes down on its wheels, its engine howls, and where it will go is shown
func _tell_over() -> void:
	face = signf(pl.p.x - x) if absf(pl.p.x - x) > 0.1 else face; if (w.ARENA.end.x - HW - x if face > 0 else x - w.ARENA.position.x - HW) < 14.0: face = -face      # it wants a run-up
	last = "over"; same = 0; feint = false; pair = false; choke = 0; over_cd = N.over_every; vx = 0; _go("tell_over"); w.emit("tell", {"k": "over", "p": Vector2(x, y + 2), "face": face, "for": n("tell_over")})
## broken pipes: a hiss, then a column of steam that carries him up
func _steam(dt: float) -> void:
	if not parts.off("pipes") or hp <= 0: return
	steam_t += dt; var was := hot; hot = steam_t > N.steam_every and steam_t < N.steam_every + N.steam_t
	if steam_t - dt <= N.steam_every - N.steam_tell and steam_t > N.steam_every - N.steam_tell: w.emit("steam_tell", {"p": Vector2(steam().get_center().x, y + H)})
	if hot and not was: w.emit("steam", {"p": Vector2(steam().get_center().x, y + H)})
	if hot and pl.a == null and not pl.dead and steam().intersects(pl.body()): pl.v.y = maxf(pl.v.y, N.steam_v); pl.ground = false; pl.dash_ok = true
	if steam_t > N.steam_every + N.steam_t: steam_t = 0.0
## a thread low over the floor: whatever runs through it falls over its own feet
func _trip() -> void:
	if absf(vx) > 5.0 and st in ["charge", "gore"]:      # any thread across its way
		for l in w.ties.lines: if not l.a.boss and not l.b.boss and l.a.part == "" and l.b.part == "" and l.age > 0.1 and World.crosses(Rect2(x - HW, y, HW * 2, H - 0.4), l.a.p, l.b.p): _fell(Vector2(x + face * HW, y + 0.6)); w.ties.torn(l); return
	if w.trap.is_empty() or absf(vx) < 5.0 or st not in ["charge", "gore"] or (w.trap.x - x) * signf(vx) > HW or (w.trap.x - x) * signf(vx) < 0: return
	var at := Vector2(w.trap.x, w.trap.y); w.trap = {}; if w.ties.carry and w.ties.carry.kind == "peg": w.ties.carry = null
	_fell(at)
func _fell(at: Vector2) -> void:
	trips += 1; w.ties.link("trip", at); w.emit("trip", {"p": at, "d": Vector2(signf(vx), 0)}); pl._feed("trap"); pl.feat("trap"); vx *= 0.45; damage(N.trap_dmg, "trap", at, true); if hp <= 0 or st == "roar": return
	parts.wear("wheel_f", 45.0, true); if hp <= 0 or st == "roar": return
	_reel("trap"); vx = face * 7.0; _shove(N.trap_stg + (N.over_stg if over else 0.0)); over = false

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
		if not b.mine:      # a plate or its armour in between: it takes the bolt
			for q in w.ties.things: if w.ties.CAN[q.kind].has("shield") and q.rect().grow(0.35).has_point(b.p): bolts.erase(b); q.v += b.v.normalized() * 4.0; w.emit("blocked", {"p": b.p}); w.ties.also("block", b.p); break
			if b not in bolts: continue
		if b.mine and body().grow(0.2).has_point(b.p): bolts.remove_at(i); damage(N.bolt_dmg, "bolt", b.p, true, b.v.normalized()); _shove(N.bolt_stg); continue
		if not b.mine and pl.body().grow(0.12).has_point(b.p) and pl.hurt(b.p, "bolt"): bolts.remove_at(i); continue
		if w.solid_at(b.p) or b.t > 6: w.emit("fizz", {"p": b.p}); bolts.remove_at(i)
## where they meet: its back is a floor that throws him off, its front hurts when it runs
func _touch(dt: float) -> void:
	if hp <= 0: return
	horn.p = Vector2(x + face * 2.3, y + H + 0.9); horn.v = Vector2(vx, 0)
	for k in grips: grips[k].on = on and parts.st(k) == Parts.LOOSE; grips[k].p = parts.at(k); grips[k].v = horn.v
	top.on = not pl.dead; top.r = Rect2(x - HW + 0.2, y + H - 0.4, HW * 2 - 0.4, 0.4)
	if pl.ground and pl.ground_s == top:
		pl.p.x += vx * dt; ride += dt
		if ride > N.buck: ride = 0; pl.v = Vector2(-face * 6.0, 17.0); pl.ground = false; pl.dash_ok = true; w.emit("buck", {"p": pl.p})
	else: ride = 0
	if st == "charge" and absf(vx) > 6 and pl.a != horn and body().grow(-0.25).intersects(pl.body()) and pl.p.y < y + H - 0.1: pl.hurt(Vector2(x, y), "charge")
