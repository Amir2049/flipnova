extends RefCounted
# A HAND THAT PLAYS ONE THING (16.0): for pictures, films and the tests of the real game. godot ... -- --auto --way --from=4 --hand=kick
# A plan is a list of [until(), what is held, longest]. The *_p of a button is there in the first step only. It presses buttons and nothing else, the game does the rest.
var pl; var w; var b; var rings := true; var react := 0.2; var style := ""; var tricks := []; var stay := false; var plan := []; var i := 0; var t := 0.0; var new_ := true; var name_ := ""; var log_ := []
func none() -> Dictionary: return {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash": false, "dash_p": false, "hit": false, "hit_p": false}
func input(dt: float) -> Dictionary:
	if plan.is_empty(): plan = _plans(name_); i = 0
	t += dt; while i < plan.size() and (not new_ and (plan[i][0].call() or t > plan[i][2])): i += 1; t = 0.0; new_ = true
	var o := none(); if i >= plan.size(): return o
	for k in plan[i][1]: o[k] = plan[i][1][k]
	if o.has("dx"): o.x = o.dx * side; o.erase("dx")      # towards the other one
	if o.has("near"): o.erase("near"); var l2 := _near(); var s2: float = signf(mark.p.x - pl.p.x) if mark else 0.0; o.x = s2 if l2 > 3.4 else -0.7 * s2 if l2 < 2.7 else 0.0
	if o.has("go"): o.erase("go"); var l := _near(); o.x = 0.0 if l > 90.0 else signf(mark.p.x - pl.p.x) * (0.7 if l > 2.3 else 0.0); o.x = -signf(mark.p.x - pl.p.x) if l < 5.6 and mark.st in ["tell", "cut"] else o.x
	if new_: for k in ["jump", "thread", "dash", "hit"]: o[k + "_p"] = o[k] and not (i > 0 and plan[i - 1][1].get(k, false)) or plan[i][1].get(k + "_p", false)
	new_ = false; return o
func done() -> bool: return not plan.is_empty() and i >= plan.size()
func ang() -> float: return atan2(pl.p.x - pl.a.p.x, pl.a.p.y - pl.p.y) if pl.a else 0.0
func _no() -> bool: return false
func _wait(s: float, o := {}) -> Array: return [_no, o, s]
## up to the ring before the landing and off it at `at` rad
func _swing(at: float) -> Array:
	return [_wait(0.35), [func(): return pl.p.x > -417.4, {"x": 1.0}, 3.0], [func(): return pl.v.y < 6.0, {"x": 1.0, "jump": true}, 0.25], [func(): return pl.a != null and pl.v.x > 0.0 and ang() > at, {"x": 1.0, "thread": true}, 2.6]]
func _plans(k: String) -> Array:
	var land: Callable = func(): return pl.ground
	match k:
		"kick": return _swing(0.75) + [_wait(0.10, {"x": 0.3}), _wait(0.08, {"hit": true}), [land, {}, 3.0], _wait(1.0)]
		"cut": return _swing(0.75) + [_wait(0.10, {"x": 1.0}), _wait(0.08, {"x": 0.4, "y": 1.0, "hit": true}), [land, {"x": 0.4, "y": 1.0}, 3.0], _wait(0.3)]
		"miss": return _swing(0.75) + [_wait(0.10, {"x": 0.3}), _wait(0.08, {"hit": true}), _wait(0.12), _wait(0.4, {"x": -1.0}), [land, {}, 3.0], _wait(0.5)]
		"land": return _swing(0.75) + [[land, {}, 3.0], _wait(0.3)]
		"ring": return _swing(0.75) + [_wait(0.10, {"x": 0.3}), _wait(0.08, {"hit": true}), [func(): return pl.hit_done and pl.id == "flykick", {}, 2.0], _wait(0.25, {"x": 1.0}), [func(): return pl.a != null and ang() > 0.7, {"x": 1.0, "thread": true}, 2.0], [land, {"x": 1.0}, 2.0], _wait(0.6)]
		# THE LANE: over the ring, through the rope, on to the two of them
		"back": return _lane() + [_up(0.0), [func(): return other != null and other.v.y < 5.0, {}, 0.5], _wait(0.07, {"thread": true}), [func(): return mark != null and mark.st == "air" and mark.p.distance_to(pl.p) < 2.7, {}, 0.6], _wait(0.07, {"hit": true}), _wait(0.12), _wait(0.07, {"hit": true}), _wait(0.9)]
		"after": return _lane() + [_up(0.0), _wait(0.10), _wait(0.10, {"jump": true}), [func(): return pl.v.y < 7.0, {}, 0.4], _wait(0.07, {"hit": true}), _wait(0.13), _wait(0.07, {"hit": true}), _wait(0.14), [func(): return pl.id == "dive", {"dx": 0.75, "y": -0.72, "hit": true}, 0.1], [func(): return pl.ground, {"dx": 0.75, "y": -0.72}, 1.2], _wait(0.8)]
		"leave": return _lane() + [_up(0.75), _wait(1.4)]
		"through": return _lane() + [_up(0.0), _wait(0.10), _wait(0.10, {"jump": true}), [func(): return pl.v.y < 7.0, {}, 0.4], _wait(0.07, {"hit": true}), _wait(0.14), _wait(0.07, {"dash": true}), _wait(0.16), _wait(0.07, {"hit": true}), _wait(1.0)]
		"off": return _lane() + [_up(0.0), _wait(0.10), _wait(0.10, {"jump": true}), [func(): return pl.v.y < 7.0, {}, 0.4], _wait(0.07, {"y": -1.0, "hit": true}), _wait(0.40), _wait(0.5, {"y": -1.0, "hit": true}), [func(): return pl.ground, {"y": -1.0}, 1.0], _wait(0.9)]
		"throw": return _lane(false).slice(0, -2) + [[func(): _near(); return mark != null and mark.st in ["tell", "cut"] and w.puppets.coming(pl)[0] < 0.10, {"near": true}, 8.0], _wait(0.07, {"hit": true}), [func(): return pl.counter_t > 0.0, {}, 0.5], _wait(0.10), _wait(0.07, {"dx": 0.9, "hit": true}), _wait(1.4)]
		"stop": return _lane() + [_up(0.0), _wait(0.03), _wait(0.07, {"dash": true, "dx": -1.0}), _wait(0.5)]
		"slam": return _lane(false) + [_wait(0.14, {"jump": true}), _wait(0.05), _wait(0.5, {"y": -1.0, "hit": true}), [func(): return pl.ground, {"y": -1.0}, 1.0], _wait(0.7)]
	return [_wait(9.0)]
var mark = null; var other = null; var side := 1.0      # who goes up; the same, while he is up; where the other one stands
func _men() -> Array: return w.puppets.list.filter(func(q): return q.up() and q.kind == "sword" and q.p.x > -385.5 and q.p.x < -366.0)
## to the lane; with go: up to the nearer one, and not into his blade
func _lane(go := true) -> Array:
	var out: Array = _swing(0.75) + [_wait(0.10, {"x": 1.0}), _wait(0.08, {"x": 0.4, "y": 1.0, "hit": true}), [func(): return pl.ground, {"x": 0.4, "y": 1.0}, 3.0]]
	if not go: return out + [[func(): return pl.p.x < -386.5, {"x": -1.0}, 0.8], _wait(0.1)]
	return out + [[func(): return pl.hit_t < 0.0 and _near() < 2.5 and not mark.st in ["tell", "cut"], {"go": true}, 6.0]]
func _near() -> float:
	var l := 99.0; for q in _men(): if absf(q.p.x - pl.p.x) < l: l = absf(q.p.x - pl.p.x); mark = q
	for q in _men(): if q != mark: side = signf(q.p.x - mark.p.x + 0.001)
	return l
func _up(x: float) -> Array: return [func(): other = mark; return pl.id == "upper" and pl.hit_done, {"dx": x, "y": 1.0 if x == 0.0 else 0.72, "hit": true}, 0.3]
