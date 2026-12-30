extends RefCounted
# WHAT TO DO NOW. One goal (his ropes), one sign at a time, on the thing itself: the picture of the button and at most three short words. Nobody has to read at the bottom of the screen where his thumbs are.
#   sign    {k: which button, say: the word, at: where in the world, down: the tail points down}
#   far     the next rope, when it is outside the picture: an arrow at the edge with how far it is
# Only reads. What he has done often enough is not said again (prefs.known). docs/2026-12-28-ropes.md
const SAY := {"k_fire": ["hit", "FIRE"], "k_lit": ["hit", "KICK IT AWAY"], "k_back": ["hit", "HIT IT BACK"], "k_ball": ["hit", "KICK IT"], "k_keg": ["hit", "KICK IT"], "k_fan": ["hit", "HIT IT"], "k_gun": ["jump", "JUMP IN"], "k_ship": ["jump", "GET ON"], "k_wind": ["jump", "HOLD: FLY UP"], "move": ["move", "RUN"], "jump": ["jump", "JUMP"], "signal": ["jump", "GET ON"], "wheel": ["jump", "JUMP ON"], "rail": ["jump", "LAND ON IT"], "zip": ["dash", "DASH"], "break": ["dash", "DASH"], "cart": ["thread", "HOLD"], "wrist": ["thread", "HOLD"], "relay": ["hit", "HIT"], "drum": ["hit", "HIT"], "shield": ["jump", "JUMP OVER"], "iron": ["hit", "HIT"],
	"p_hit": ["hit", "HIT"], "p_star": ["hit", "HIT NOW"], "p_red": ["dash", "GET OUT"], "p_king": ["hit", "INTO HIM"], "s_open": ["thread", "HOLD: GRAB"], "s_held": ["thread", "LET GO: THROW"], "s_star": ["hit", "HIT NOW"], "s_red": ["dash", "GET OUT"], "s_jump": ["jump", "JUMP"], "s_drive": ["hit", "DRIVE IT DOWN"], "s_clash": ["hit", "HEADS TOGETHER"], "r_limp": ["thread", "GRAB HIM"], "r_ball": ["hit", "TAKE HIM ALONG"], "r_fly": ["hit", "LET HIM FLY"], "r_bell": ["hit", "DOWN + HIT"], "r_hook": ["hit", "KICK HIM"], "r_up": ["thread", "UP + LET GO"], "r_tear": ["thread", "TEAR IT OFF"], "r_acro": ["jump", "UP TO HIM"], "r_fray": ["thread", "SWING + HIT"], "v_take": ["thread", "HOLD"], "v_held": ["thread", "LET GO"], "v_weak": ["jump", "TAKE HIM"], "v_draw": ["hit", "PULL"],
	"king": ["hit", "CUT"], "lies": ["hit", "CUT"], "stuck_": ["hit", "CUT"], "limp": ["hit", "CUT"], "face": ["thread", "UP HERE"], "strings": ["thread", "HOLD"], "mark": ["dash", "GET OUT"], "over": ["jump", "JUMP"], "arc": ["hit", "HIT THE STAR"], "bolt": ["hit", "HIT BACK"], "counter": ["hit", "HIT"], "free": ["hit", "HOLD"], "now": ["jump", "JUMP"], "pad": ["jump", "BOUNCE"], "climb": ["move", "CLIMB"], "kick": ["jump", "WALL TO WALL"], "sail": ["jump", "HOLD: SAIL"]}
const EDGES := [[-751.6, -44.7], [-599.5, -36.0], [-556.6, -36.0]]      # the first things to jump over
const SWINGS := 4; const CUTS := 3
var m; var sign := {}; var far := {}; var calm := 1.0; var held := 0.0      # calm: the first time a ring is there, and the first time to let go, time waits for him
var warned := {}
func setup(main) -> void: m = main
func knows(k: String) -> int: return m.prefs.known.get(k, 0)
## once a step, after m.hint has been chosen. Takes the hint away when it can be shown on the thing
func look(dt: float) -> void:
	sign = {}; far = {}; var pl = m.pl; var w = m.w; var fight: bool = m.boss.on; if m.intro > 0 and m.hint in SAY: m.hint = ""
	if m.heaven: calm = 1.0; if m.mode == "play" and not pl.dead and m.intro <= 0: sign = m.heaven.look()
	if m.mode != "play" or pl.dead or m.intro > 0 or w.j == null or w.stays.list.is_empty(): calm = 1.0; return
	var s = w.stays.next(pl.p.x) if not fight else null; if s: far = {"at": Vector2(s.x, maxf(s.y0 + 2.6, minf(pl.p.y, s.y0 + 12.0))), "m": s.x - pl.p.x, "s": s}
	var first: String = m.hint; var danger: bool = first.begins_with("lost_") or first in ["low", "high", "hand", "press", "easier"]; var swing: Dictionary = {} if fight else _swing(dt)
	var thing: String = "" if fight else _thing(); if thing in ["k_fire", "k_lit", "k_back"]: sign = {"k": SAY[thing][0], "say": SAY[thing][1], "at": thing_at}; m.hint = ""; return      # these cannot wait
	if danger: return
	var up_ := _lane(); if not up_.is_empty() and not (first in ["p_star", "p_red", "now"]): sign = up_; m.hint = ""; return
	var it := _hit(); if not it.is_empty() and not (first in ["p_star", "p_red", "now", "s_star", "s_red", "s_jump"]): sign = it; m.hint = ""; return
	if thing != "" and SAY[thing][0] == "hit" and not pl.ground: thing = ""      # in the air HIT is what he means now, and that has no word here
	if thing != "" and not (first in ["p_star", "p_red", "now", "s_star", "s_red", "s_jump"]): sign = {"k": SAY[thing][0], "say": SAY[thing][1], "at": thing_at}; m.hint = ""; return
	if first.begins_with("s_") or first.begins_with("r_"): var on_ = _where(first); if on_ != null: sign = {"k": SAY[first][0], "say": SAY[first][1], "at": on_}; m.hint = ""; return
	if not swing.is_empty() and not (first in ["p_star", "p_red", "now"]): sign = swing
	elif SAY.has(first): var at = _where(first); if at != null: sign = {"k": SAY[first][0], "say": SAY[first][1], "at": at}
	if sign.get("k", "") == "hit" and pl.hit_t >= 0.0 and not pl.ground: sign = {}
	if not sign.is_empty() or first in ["thread", "again", "jump", "move", "pad", "climb", "kick", "sail"]: m.hint = ""      # these are said at the thing or not at all: two places to read are one too many
## 16.0: what HIT would do in this moment, decided in the rules (sim/intent.gd): the word stands on the one it is for. What he has often done is not said any more, his rope and the bell always are
const TOLD := {"KICK HIM": ["flykick", 4], "TAKE HIM ALONG": ["ball", 3], "LAUNCH": ["upper", 3], "KICK DOWN": ["dive", 3], "THROW HIM": ["toss", 5], "BOUNCE": ["bounce", 2]}
## the lane: one of them is up there. First JUMP, when he knows that THREAD, then DASH; and before all that how he gets him up
func _lane() -> Dictionary:
	var a = m.pl.air; if not a.on() or m.pl.wv.q: return {}
	if a.lifted and knows("chase") < 3 and a.says("jump") != "": return {"k": "jump", "say": "AFTER HIM", "at": a.lifted.p + Vector2(0, 1.9)}
	if a.lifted and knows("chase") >= 3 and knows("recall") < 2 and a.says("thread") != "": return {"k": "thread", "say": "PULL HIM BACK", "at": a.lifted.p + Vector2(0, 1.9)}
	if not m.pl.ground and knows("chase") >= 3 and knows("recall") >= 2 and knows("through") < 2 and a.says("dash") != "": var z = a.through(Vector2.ZERO); return {"k": "dash", "say": "THROUGH HIM", "at": z.p + Vector2(0, 1.9)}
	if m.pl.ground and m.pl.p.x > -381.5 and m.pl.p.x < -366.0 and knows("upper") < 3 and m.pl.counter_t <= 0.0 and m.pl.hit_t < 0.0: var z = a.to_lift(Vector2.ZERO); if z and z.st != "tell": return {"k": "hit", "say": "UP + HIT", "at": z.p + Vector2(0, 2.1)}
	return {}
func _hit() -> Dictionary:
	var o: Dictionary = m.pl.mind.now; var say: String = o.say; if say == "" or o.who == null or m.pl.wv.q or m.pl.wv.rope.ball or m.pl.hit_t >= 0.0 and not m.pl.ground: return {}      # the blow is on its way: nothing to press
	if TOLD.has(say) and knows(TOLD[say][0]) >= TOLD[say][1] or say in ["KICK", "WIND"]: return {}
	var w = m.w; var z = o.who; if say == "CUT": return {"k": "hit", "say": say, "at": Vector2(z.x, clampf(m.pl.p.y + 2.3, z.y0 + 3.0, z.y0 + 20.0))}
	return {"k": "hit", "say": say, "at": z.p + Vector2(0, 2.1 if not say == "AGAIN" else 2.6)}
## 15.0: the machines of his plays. Each says its word until he has done it three times; how to get out of a cannon and what burns is always said
const OFTEN := 3; var thing_at := Vector2.ZERO
func _thing() -> String:
	var g = m.w.props; if g == null: return ""
	var p: Vector2 = m.pl.p; if g.inside: thing_at = g.inside.mouth() + Vector2(-2.6, 0.8); return "k_fire"
	var best := ""; var far_ := 13.0
	for z in g.things:
		var x: float = z.p.x - p.x; var d: float = p.distance_to(z.p); if d > 15.0 or z.st in ["gone", "come"]: continue
		if z.kind == "keg" and not z.ours and z.st == "lit" and d < 4.5: thing_at = z.p + Vector2(0, 1.9); return "k_lit"
		if z.kind == "ball" and not z.ours and z.v.x * x < 0.0 and d < 11.0 and knows("k_back") < OFTEN: thing_at = z.p + Vector2(0, z.r + 1.2); return "k_back"
		if x < -1.0 or x > far_ or absf(z.p.y - p.y) > 5.0 or m.pl.a: continue
		var k: String = {"ball": "k_ball", "keg": "k_keg", "fan": "k_fan", "cannon": "k_gun"}.get(z.kind, ""); if k == "" or knows(k) >= OFTEN or not z.ours or z.st == "roll" or z.kind == "fan" and (z.t < 3.0 or m.w.puppets.alive().is_empty()): continue
		if z.kind == "cannon" and z.big > 1.0 and m.w.strong and m.w.strong.q: continue
		best = k; far_ = x; thing_at = z.p + Vector2(0, {"ball": z.r + 1.2, "keg": 1.9, "fan": 2.4, "cannon": 4.6 * z.big}[z.kind])
	if best != "": return best
	for o in g.ships: if o.st == "wait" and knows("k_ship") < OFTEN and p.x > o.x - 14.0 and p.x < o.x + 1.0: thing_at = Vector2(o.x + 2.0, o.y + 3.2); return "k_ship"
	for o in g.winds: if knows("k_wind") < 2 and not m.pl.ground and m.pl.a == null and o.k > 0.4 and o.r.grow(1.5).has_point(p) and not m.pl.cl.open(): thing_at = p + Vector2(0, 2.7); return "k_wind"
	return ""
## the thread, until he can do it: HOLD on the ring, LET GO over his head when the moment is there. The very first time everything waits
func _swing(dt: float) -> Dictionary:
	var pl = m.pl; calm = move_toward(calm, 1.0, dt * 3.0); var n := knows("thread") + knows("again"); if n >= SWINGS and pl.a == null or pl.p.x > m.w.Stage.X0: return {}
	if pl.wv.on() and pl.wv.rope.ball or m.w.strong and m.w.strong.q or pl.a == null and m.w.puppets.alive().any(func(q): return absf(q.p.x - pl.p.x) < 13.0 and absf(q.p.y - pl.p.y) < 8.0): return {}      # in a fight the ring over it has no sign of its own
	if pl.a and pl.zip_t <= 0 and pl.lift_t <= 0 and n <= SWINGS:
		held += dt; var good: bool = pl.v.x > 3.0 and pl.p.x > pl.a.p.x + 0.8 and pl.v.y > 0.5; if good and knows("let") < 2: calm = 0.30
		return {"k": "thread", "say": "LET GO" if good else "HOLD", "at": pl.p + Vector2(0, 2.5), "go": good}
	held = 0.0; if pl.lift_t > 0: return {}
	var q = pl.aim; var over: bool = not pl.ground and (m.w.floor_under(pl.p.x + 1.0, pl.p.y) < pl.stood - 6.0 or pl.p.y < pl.stood - 0.6)
	if q == null or q.kind != "ring": q = null; for z in m.w.anchors: if z.on and z.kind == "ring" and not z.tie and z.p.x > pl.p.x + 1.0 and z.p.x < pl.p.x + 14.0 and absf(z.p.y - pl.p.y) < 14.0 and (q == null or z.p.x < q.p.x): q = z
	if q == null: return {}
	if over and pl.aim and knows("thread") < 2 and pl.v.y < 3.0: calm = 0.22
	if pl.ground and q.p.x - pl.p.x > 9.0: return {}
	return {"k": "thread", "say": "HOLD", "at": q.p + Vector2(0, 1.7)}
func _pup(kinds: Array):
	var best = null; for q in m.w.puppets.alive(): if q.kind in kinds and (best == null or absf(q.p.x - m.pl.p.x) < absf(best.p.x - m.pl.p.x)): best = q
	return best
## where in the world this is to be done. null = it has no place, it is said at the bottom
func _where(k: String):
	var p: Vector2 = m.pl.p; var w = m.w; var b = m.boss
	match k:
		"move": return p + Vector2(0, 2.7)
		"jump":
			for q in EDGES: if q[0] > p.x - 0.3 and q[0] - p.x < 14.0: return Vector2(q[0], q[1] + 3.0)
			return null
		"pad":
			for s in w.j.pads: if s.r.end.x > p.x and s.r.position.x - p.x < 12.0: return Vector2(s.r.get_center().x, s.r.end.y + 2.4)
			return null
		"climb": return Vector2(-691.4, clampf(p.y + 1.2, -38.0, -32.6))
		"kick": return p + Vector2(0, 2.5)
		"sail": return p + Vector2(0, 2.7)
		"signal": return Vector2(-190.5, w.j.TOP + 3.2)
		"wheel":
			var best = null; for z in w.j.wheels: for s in z.plates: var c: Vector2 = s.r.get_center(); if c.distance_to(p) < 9.0 and c.y > p.y - 2.5 and c.x > p.x - 1.0 and (best == null or c.distance_to(p) < best.distance_to(p)): best = c
			return best + Vector2(0, 1.9) if best != null else null
		"rail", "zip", "iron": return null if m.pl.aim == null or k != "zip" else m.pl.aim.p + Vector2(0, 1.7)
		"break": return Vector2(121.5, 17.2)
		"cart":
			for c in w.stage.carts: if absf(c.p.x - p.x) < 16.0 and absf(c.p.y - p.y) < 12.0: return c.an.p + Vector2(0, 1.7)
			return null
		"wrist": return b.cur.ring.p + Vector2(0, 1.7) if b.guest else null
		"drum":
			for l in w.stage.lifts: if absf(l.drum.get_center().x - p.x) < 16.0: return l.drum.get_center() + Vector2(0, 2.3)
			return null
		"relay", "shield": var q = _pup(["hang"] if k == "relay" else ["shield"]); return q.p + Vector2(0, 2.6) if q and absf(q.p.x - p.x) < 16.0 else null
		"p_hit", "p_star", "p_king", "v_take", "v_weak": var q = m.pl.prey if k == "v_take" and m.pl.prey else m.pl.wv.q if k == "v_weak" else _pup(["sword", "drop", "shield"]); return q.p + Vector2(0, 2.2) if q else null
		"r_limp": var q = m.limp_one(); return q.p + Vector2(0, 2.1) if q else null
		"r_ball": var q = m.pl.wv.rope.prey(); return q.p + Vector2(0, 2.1) if q else null
		"r_hook": var q = m.pl.wv.rope.far_one(Vector2.ZERO); return q.p + Vector2(0, 2.1) if q else null
		"r_up": var a = m.pl.wv.rope.ring_for(Vector2(0, 1)); return a.p + Vector2(0, 1.7) if a else null
		"r_tear": return m.pl.prey.p + Vector2(0, 2.3) if m.pl.prey else null
		"r_acro": var q = _pup(["acro"]); return q.p + Vector2(0, -2.6) if q else null
		"r_fray": return Vector2(b.cur.p.x, minf(b.cur.high() + 2.4, p.y + 9.0))
		"r_fly", "r_bell": return p + Vector2(0, 2.6)
		"s_open": return w.strong.q.p + Vector2(0, 2.4) if w.strong.q else null
		"s_star", "s_red", "s_jump", "s_drive", "s_held", "s_clash", "v_held", "p_red", "v_draw", "mark", "over", "arc", "counter", "free", "now": return p + Vector2(0, 2.6)
		"bolt":
			var best = null; for q in b.bolts: if best == null or q.p.distance_to(p) < best.p.distance_to(p): best = q
			return best.p + Vector2(0, 1.4) if best != null else null
		"king", "lies", "stuck_", "limp", "face": return Vector2(b.cur.p.x, minf(b.cur.high() + 2.4, p.y + 9.0)) if k != "face" else b.cur.p + Vector2(0, 4.6)
		"strings":
			for q in b.strings: if q.on: return q.p + Vector2(0, 1.6)
	return null
