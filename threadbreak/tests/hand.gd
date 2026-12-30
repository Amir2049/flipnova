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
	return [_wait(9.0)]
