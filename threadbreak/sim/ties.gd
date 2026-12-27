extends RefCounted
# THREADS BETWEEN TWO THINGS, and the things themselves. Render-free, fixed steps, no physics engine. What happens follows from what a thing CAN do, not from a rule for every pair.
#   a thread that ends on something that moves is ELASTIC: it shortens and pulls both ends together, by what they weigh       a thread between two things that stand still is TIGHT: a floor to slide on, a bow, a bar across its way
#   how hard it pulls is one number, 0..1:  under .4 calm   .7 it builds up   .9 strong   above: it is about to snap
const T := preload("res://sim/tune.gd")
const TWO := 2               # so many at once; the oldest makes room
const FAR := 19.0; const NEAR := 1.6
const STIFF := 120.0; const DAMP := 16.0; const MOST := 600.0      # force = STIFF * how far it is stretched + DAMP * how fast, never under 0, never over MOST
const SHORT := 0.5; const TIGHTEN := 4.0      # an elastic one shortens to half, so many m/s
const STAGE := [0.40, 0.70, 0.90]; const HOLD := 0.22; const HOLD_W := 0.9      # s over the last stage until it snaps (on a winch longer)
const LIFE := 14.0; const CARRY := 6.0
const LINK := 2.2            # s in which the next thing still belongs to the same chain
const BACK := 3.0; const RISE := 5.0      # a weight lies so long, then it is pulled up again
const MEMORY := 64            # steps of chains it remembers
const OWN := 5.0             # s in which what he set going is his blow
# --- standing on a tight one
const SLIDE := 22.0; const PACE := 11.0; const PUSH := 40.0; const STEEP := 1.7; const SAG := 1.5; const DRAW := 0.75; const BOW := 11.0
# --- what things can do
const CAN := {
	"ring": {}, "peg": {}, "winch": {"wind": 5.0}, "horn": {"mass": 12.0}, "part": {"mass": 12.0},
	"weight": {"mass": 6.0, "half": Vector2(0.85, 0.75), "chain": 620.0, "hp": 30.0, "why": "iron", "dmg": [24.0, 58.0], "stg": [20.0, 42.0], "kick": 5.0},
	"plate": {"mass": 2.0, "lasts": 2, "half": Vector2(0.80, 0.24), "why": "plate", "dmg": [10.0, 24.0], "stg": [8.0, 18.0], "kick": 20.0, "shield": true},
	# what comes off the beast (sim/parts.gd): a wheel rolls, its armour is a floor and a shield, a horn flies well
	"wheel": {"mass": 4.0, "lasts": 3, "half": Vector2(0.95, 0.95), "why": "wheel", "dmg": [14.0, 34.0], "stg": [12.0, 28.0], "kick": 17.0, "rolls": true},
	"armour": {"mass": 3.0, "lasts": 3, "half": Vector2(1.5, 0.20), "why": "plate", "dmg": [12.0, 28.0], "stg": [10.0, 22.0], "kick": 11.0, "shield": true, "deck": true},
	"tusk": {"mass": 1.5, "lasts": 2, "half": Vector2(0.75, 0.24), "why": "tusk", "dmg": [12.0, 28.0], "stg": [8.0, 18.0], "kick": 22.0}}
class Thing:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var kind := ""; var half := Vector2.ONE; var mass := 1.0; var hp := 0.0; var an; var hang := false; var home := Vector2.ZERO; var top := Vector2.ZERO; var long := 0.0; var rise := false; var lie := 0.0; var by := 0.0; var rest := 0.0; var turn := 0.0; var down := false; var hits := 0; var deck = null
	func rect() -> Rect2: return Rect2(p - half, half * 2)
class Line:
	var a; var b; var rest := 0.0; var goal := 0.0; var rate := 0.0; var ten := 0.0; var over := 0.0; var t := 0.0; var age := 0.0; var id := 0; var tight := false; var draw := 0.0; var grip := 0.0; var at := -1.0; var keep := false      # keep: belongs to the place, it is never cut and never old. at: where somebody stands on it, 0..1
	func u_at(x: float) -> float: return (x - a.p.x) / (b.p.x - a.p.x) if absf(b.p.x - a.p.x) > 0.01 else 0.0
var w; var b = null      # the world, the beast
var things: Array = []; var lines: Array = []
var carry = null; var carry_t := 0.0      # the end in his hand
var n := 0; var chain := 0; var chain_t := 0.0; var best := 0; var log := []; var steps := 0; var chains := 0      # log: {id, parent, chain, what, t, p}

static func pull(ext: float, rate: float) -> float: return 0.0 if ext <= 0.0 else clampf(STIFF * ext + DAMP * rate, 0.0, MOST)
static func stage(k: float) -> int: return 0 if k < STAGE[0] else 1 if k < STAGE[1] else 2 if k < STAGE[2] else 3
static func still(q) -> bool: return not CAN.get(q.kind, {}).has("mass")

# ------------------------------------------------------------------ what there is to tie
func thing(x: float, y: float, kind: String, top := 0.0) -> Thing:
	var c: Dictionary = CAN[kind]; var t := Thing.new(); t.p = Vector2(x, y); t.kind = kind; t.half = c.half; t.mass = c.mass; t.hp = c.get("hp", 0.0); t.home = t.p
	if top > y: t.hang = true; t.top = Vector2(x, top); t.long = top - y
	t.an = w.anchor(x, y); t.an.kind = kind; t.an.tie = true; t.an.thing = t; things.append(t)
	if c.has("deck"): t.deck = w.box(0, 1, -90, -89, "thin"); t.deck.deck = true; t.deck.on = false
	return t
func winch(x: float, y: float) -> void: var a = w.anchor(x, y); a.kind = "winch"; a.tie = true; a.wind = CAN.winch.wind
func peg(x: float, y: float) -> Object: var a = w.loose_anchor(Vector2(x, y)); a.kind = "peg"; return a
func reset() -> void:
	clear(); chain = 0; chain_t = 0; best = 0; log.clear()
	for t in things.duplicate():
		if t.long <= 0: gone(t); continue
		t.p = t.home; t.v = Vector2.ZERO; t.hang = true; t.rise = false; t.hp = CAN[t.kind].hp; t.by = 0; t.lie = 0; t.an.on = true; t.an.p = t.p; t.an.v = Vector2.ZERO
func clear() -> void: lines = lines.filter(func(q): return q.keep); carry = null; carry_t = 0

# ------------------------------------------------------------------ tying
func take(q) -> void:
	if not w.has("ties"): return
	carry = q; carry_t = CARRY; w.emit("take", {"p": q.p})
## "" = it can be tied to what he holds
func why_not(q) -> String:
	if carry == null or q == carry: return "same"
	var d: float = q.p.distance_to(carry.p); if d > FAR: return "far"
	if d < NEAR: return "near"
	for l in lines: if q in [l.a, l.b] and carry in [l.a, l.b]: return "same"
	return "wall" if w.blocked(carry.p, q.p) else ""
func line(a, b_) -> Line:
	var l := Line.new(); n += 1; l.id = n; l.a = a; l.b = b_; l.t = LIFE; l.tight = still(a) and still(b_); l.rest = a.p.distance_to(b_.p); var wind: float = maxf(a.wind, b_.wind)
	l.goal = l.rest if l.tight or "peg" in [a.kind, b_.kind] else NEAR if wind > 0 else maxf(NEAR, l.rest * SHORT); l.rate = wind if wind > 0 else TIGHTEN; return l
func tie(q) -> bool:
	var no := why_not(q); if no != "": w.emit("tie_no", {"p": q.p, "why": no}); return false
	var mine := lines.filter(func(q): return not q.keep); if mine.size() >= TWO: untie(mine[0], "old")
	var l := line(carry, q); lines.append(l); for e in [l.a, l.b]: if e.thing: e.thing.by = LIFE
	if carry.kind == "peg": w.trap = {}      # the trap has become this thread
	carry = null; w.emit("tie", {"p": (l.a.p + l.b.p) / 2, "a": l.a.p, "b": l.b.p, "tight": l.tight}); link("tie", q.p); return true
func untie(l: Line, why: String) -> void:
	if l not in lines: return
	lines.erase(l); w.emit("untie", {"a": l.a.p, "b": l.b.p, "why": why})
## HIT into nothing but a thread
func cut(at: Vector2, r: float) -> bool:
	for l in lines:
		if l.keep or l.age < 0.4 or l.at >= 0 or Geometry2D.get_closest_point_to_segment(at, l.a.p, l.b.p).distance_to(at) > r: continue
		w.emit("cut", {"p": at, "ten": l.ten}); untie(l, "cut"); return true
	return false
func snap(l: Line) -> void:
	lines.erase(l); w.emit("snap", {"a": l.a.p, "b": l.b.p, "p": (l.a.p + l.b.p) / 2}); if l.a.wind + l.b.wind > 0 and w.gear: w.gear.choke(l.a.p if l.a.wind > 0 else l.b.p)
	if not l.tight: link("snap", (l.a.p + l.b.p) / 2)
	for e in [l.a, l.b]: if (e.boss or e.part != "") and b: b.yanked()
## the beast runs into it: it is torn, and what hung on it comes down
func torn(l: Line) -> void:
	untie(l, "torn"); for e in [l.a, l.b]: if e.thing and e.thing.hang: drop(e.thing)
## one thing led to another: tied, torn, fallen, struck ... From the third on it is worth something
func link(what: String, at: Vector2) -> void:
	if chain_t > 0 and not log.is_empty() and log[-1].what == what: chain_t = LINK; log[-1].t = w.time; return      # the same thing again keeps it alive, it does not make it longer
	chain = chain + 1 if chain_t > 0 else 1; chain_t = LINK; best = maxi(best, chain); steps += 1; if chain == 1: chains += 1
	log.append({"id": steps, "parent": log[-1].id if chain > 1 and not log.is_empty() else 0, "chain": chains, "what": what, "t": w.time, "p": at}); if log.size() > MEMORY: log.pop_front()
	w.emit("link", {"n": chain, "what": what, "p": at})
	if chain >= 3 and w.me: w.me.save_up(10, "chain"); w.me._feed("chain%d" % (chain % 3)); w.me.feat("chain")
## something that may be part of a chain, but never begins one
func also(what: String, at: Vector2) -> void: if chain_t > 0: link(what, at)

# ------------------------------------------------------------------ blows on things
func struck(t: Thing, dir: Vector2, power: float, strong: bool) -> void:
	var c: Dictionary = CAN[t.kind]; t.by = OWN; t.lie = 0; w.emit("clang", {"p": t.p, "d": dir, "kind": t.kind})
	if not t.hang: t.v = dir * c.kick + Vector2(0, 3.0); return
	t.hp -= power; t.v += dir * 4.0; if t.hp <= 0 or strong: drop(t)
func drop(t: Thing) -> void: t.hang = false; t.lie = 0; t.by = maxf(t.by, OWN); w.emit("drop", {"p": t.p, "top": t.top}); link("drop", t.p)

func tick(dt: float) -> void:
	var ran := chain_t > 0; chain_t = maxf(0, chain_t - dt); if ran and chain_t <= 0: _done()
	if carry: carry_t -= dt; if carry_t <= 0 or not carry.on: w.emit("untie", {"a": carry.p, "b": carry.p, "why": "lost"}); carry = null
	for t in things: t.an.f = Vector2.ZERO
	if b: b.horn.f = Vector2.ZERO; for k in b.grips: b.grips[k].f = Vector2.ZERO
	for l in lines.duplicate(): _line(l, dt)
	for t in things.duplicate(): _thing(t, dt)
func _line(l: Line, dt: float) -> void:
	l.age += dt; if not l.keep: l.t -= dt
	if not l.a.on or not l.b.on or l.t <= 0: untie(l, "gone" if l.t > 0 else "old"); return
	if l.tight:
		l.ten = l.draw; if l.at < 0: l.draw = move_toward(l.draw, 0.0, 6 * dt)
	else:
		l.rest = move_toward(l.rest, l.goal, l.rate * dt); var d: Vector2 = l.b.p - l.a.p; var s := d.length(); l.ten = 0.0
		if s > 0.05: var e := d / s; var f := pull(s - l.rest, (l.b.v - l.a.v).dot(e)); l.ten = f / MOST; l.a.f += e * f; l.b.f -= e * f
	for e in [l.a, l.b]:      # it holds on to a loose part: that comes off, and hangs on the thread from now on
		if e.part == "" or b == null: continue
		l.grip = l.grip + dt if l.ten > b.Parts.PULLED else 0.0; if l.grip < b.Parts.PULLED_T: continue
		var t = b.parts.tear(e.part, "thread"); if t == null: untie(l, "gone"); return
		t.v = (l.a.p + l.b.p - e.p * 2.0).normalized() * 9.0; t.by = LIFE; if e == l.a: l.a = t.an
		else: l.b = t.an
		return
	l.over = l.over + dt if l.ten >= STAGE[2] else maxf(0, l.over - dt)
	if l.over > (HOLD_W if l.a.wind + l.b.wind > 0 else HOLD): snap(l)
func _thing(t: Thing, dt: float) -> void:
	t.by = maxf(0, t.by - dt); t.rest = maxf(0, t.rest - dt); t.an.p = t.p; t.an.v = t.v
	if t.rise:      # the chain takes it up again
		t.an.on = false; t.v = Vector2.ZERO; t.p = t.p.move_toward(t.home, RISE * dt); t.turn = move_toward(t.turn, 0, dt); if t.p == t.home: t.rise = false; t.hang = true; t.hp = CAN[t.kind].hp; t.an.on = true; t.an.p = t.p
		return
	t.v += (Vector2(0, -T.GRAV) + t.an.f / t.mass) * dt; t.v *= 1.0 - (1.0 if t.hang else 0.1) * dt; t.v = t.v.limit_length(T.CAP); t.p += t.v * dt
	_on_beast(t)      # before the floor: its back is a floor too
	if t not in things: return
	if t.deck: t.deck.on = false      # it is no floor for itself
	if t.hang:
		var d := t.p - t.top; var s := d.length()
		if s > t.long: var e := d / s; t.p = t.top + e * t.long; t.v -= e * maxf(0, t.v.dot(e)); if t.mass * T.GRAV * -e.y + t.an.f.dot(e) > CAN[t.kind].chain: drop(t)
	else:
		var fl: float = w.floor_under(t.p.x, t.p.y + 0.4) + t.half.y; var on := t.p.y <= fl
		if on: if t.v.y < -7: w.emit("thud", {"p": Vector2(t.p.x, fl - t.half.y), "speed": -t.v.y, "kind": t.kind})
		if on: t.p.y = fl; t.v.y = -t.v.y * 0.22 if t.v.y < -7 else maxf(t.v.y, 0.0); t.v.x = move_toward(t.v.x, 0, (3.0 if CAN[t.kind].has("rolls") else 30.0) * dt); t.lie += dt; t.turn = t.turn if CAN[t.kind].has("rolls") else lerpf(t.turn, 0, minf(1, 14 * dt))
		else: t.turn -= t.v.x * 0.35 * dt
		if on and CAN[t.kind].has("rolls"): t.turn -= t.v.x / t.half.y * dt; if absf(t.v.x) > 3.0: t.by = maxf(t.by, 0.2)      # as long as it rolls it is his
		t.down = on
		if t.long > 0 and t.lie > BACK: t.rise = true
	if w.ARENA.has_point(t.home) or t.home.x > w.ARENA.position.x:
		var lo: float = w.ARENA.position.x + t.half.x; var hi: float = w.ARENA.end.x - t.half.x; if t.p.x < lo or t.p.x > hi: t.p.x = clampf(t.p.x, lo, hi); t.v.x *= -0.7 if CAN[t.kind].has("rolls") else -0.4
	if t.deck: var d0 := Rect2(t.p.x - t.half.x, t.p.y + t.half.y - 0.4, t.half.x * 2, 0.4); t.deck.d = d0.position - t.deck.r.position if t.deck.v.x > 0 else Vector2.ZERO; t.deck.v.x = 1.0; t.deck.r = d0; t.deck.on = t.v.length() < 14.0
func _on_beast(t: Thing) -> void:
	if not (b and b.on and b.hp > 0 and t.by > 0 and t.rest <= 0 and not t.hang and b.body().intersects(t.rect())): return
	var rel: Vector2 = t.v - Vector2(b.vx, 0); if rel.length() < 6.0: return
	var c: Dictionary = CAN[t.kind]; var k := clampf((rel.length() - 6.0) / 16.0, 0, 1); t.rest = 1.0; t.v = Vector2((signf(t.p.x - b.x) if absf(t.p.x - b.x) > 0.1 else 1.0) * 6.0, 7.0); link(c.why, t.p); t.hits += 1; b.ironed(c.why, lerpf(c.dmg[0], c.dmg[1], k), lerpf(c.stg[0], c.stg[1], k), t.p, rel.normalized())
	if t.hits >= c.get("lasts", 99): w.emit("shatter", {"p": t.p}); gone(t)
func gone(t: Thing) -> void:
	t.an.on = false; w.anchors.erase(t.an); things.erase(t); if t.deck: t.deck.on = false; w.solids.erase(t.deck)
## a chain is over: what led to what, once
func _done() -> void:
	if chain >= 2: w.emit("chain_done", {"n": chain, "steps": log.filter(func(e): return e.chain == chains).map(func(e): return e.what)})
	chain = 0
