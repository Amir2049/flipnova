extends RefCounted
# WHO MAY STRIKE NOW. One list for the king, his puppets and what moves on the way. Render-free. Plan: docs/action-progress.md
# Two tokens. A light blow takes one, a great one both. They are taken when the warning begins and given back when it is over, broken off, or its owner is gone.
#   ask() every step while one wants to strike; the answer comes from tick(): who has waited longest, who is seen, who is near, who did not just strike
#   nothing begins that would leave him no place to be: `escape` tries where he can get to in time
const T := preload("res://sim/tune.gd")
const TOKENS := 2
const COST := {"slam": 2, "sweep": 2, "clap": 2, "chomp": 2, "swing": 2, "spit": 1, "needle": 1, "strong": 2, "cut": 1, "fall": 1, "bash": 1}
const SEEN := Vector2(15.0, 9.5)      # who is further from him than this is not in the picture: he does not begin
const STARVE := 1.2                   # s after which nobody may go before the one who has waited longest
const REACT := 0.55                   # he sees it, then he moves
var w; var held := {}                 # who -> {cost, kind, zone, t}
var wants := {}                       # who -> {kind, zone, wait, new}
var last = null; var log := []        # what was given, for the checks and the debug picture: {who, kind, t, why}
func clear() -> void: held.clear(); wants.clear(); last = null
func used() -> int: return held.values().reduce(func(s, q): return s + int(q.cost), 0)
func has(who) -> bool: return held.has(who)
## zone: where it will hurt. true = he may, from now on it is his
func ask(who, kind: String, zone := Rect2()) -> bool:
	if held.has(who): return true
	if wants.has(who): wants[who].kind = kind; wants[who].zone = zone; wants[who].new = true
	else: wants[who] = {"kind": kind, "zone": zone, "wait": 0.0, "new": true}
	return false
## what begins at once because its owner alone decides (the king, when nobody else strikes): the same rules, without the queue
func take(who, kind: String, zone := Rect2()) -> bool:
	if held.has(who): held[who] = {"cost": COST[kind], "kind": kind, "zone": zone, "t": 0.0}; return true
	if used() + COST[kind] > TOKENS or not escape(zone): return ask(who, kind, zone)
	_give(who, kind, zone); return true
func done(who) -> void: held.erase(who); wants.erase(who)
func _give(who, kind: String, zone: Rect2) -> void:
	held[who] = {"cost": COST[kind], "kind": kind, "zone": zone, "t": 0.0}; wants.erase(who); last = who; log.append({"who": who, "kind": kind, "t": w.time}); if log.size() > 200: log.pop_front()
func rank(who, q: Dictionary) -> float: return q.wait * 1.6 + float(COST[q.kind]) * 0.5 - (0.6 if who == last else 0.0) - (q.zone.get_center().distance_to(w.me.p) * 0.04 if q.zone.has_area() else 0.0)
func tick(dt: float) -> void:
	for k in held: held[k].t += dt
	var best = null; var br := -INF
	for k in wants.keys():
		var q: Dictionary = wants[k]; if not q.new: wants.erase(k); continue      # he no longer asks
		q.new = false; q.wait += dt; var r := rank(k, q); if r > br: br = r; best = k
	if best == null: return
	var room := TOKENS - used(); var top: Dictionary = wants[best]
	if COST[top.kind] <= room and escape(top.zone): _give(best, top.kind, top.zone); return
	if top.wait > STARVE: return
	for k in wants: if k != best and COST[wants[k].kind] <= room and escape(wants[k].zone): _give(k, wants[k].kind, wants[k].zone); return
## the places that hurt already or soon: what is held, and iron that comes down
func zones() -> Array:
	var out := []; for k in held: if held[k].zone.has_area(): out.append(held[k].zone)
	if w.j: for z in w.j.presses: if z.st != "up" and absf(z.x0 - w.me.p.x) < 12: out.append(Rect2(z.x0, z.y, z.x1 - z.x0, w.j.PRESS.tall))
	return out
## is there a place he can be at in time, on the floor or over it?
func escape(zone: Rect2) -> bool:
	if not zone.has_area(): return true
	var all := zones(); all.append(zone); var p: Vector2 = w.me.p; var h := Vector2(T.HX, T.HY)
	for d in [0.0, 1.5, -1.5, 3.0, -3.0, 4.5, -4.5]:
		for up in [0.0, 2.4]:
			var c := p + Vector2(d, up); if up > 0 and absf(d) > 3.0: continue
			var b := Rect2(c - h, h * 2); if w.blocked(p, c) or up == 0.0 and w.floor_under(c.x, p.y) < p.y - T.HY - 3.0: continue
			if not all.any(func(z): return z.intersects(b)): return true
	return false
func seen(at: Vector2) -> bool: return absf(at.x - w.me.p.x) < SEEN.x and absf(at.y - w.me.p.y) < SEEN.y
