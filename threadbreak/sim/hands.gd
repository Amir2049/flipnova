extends RefCounted
# Unsteady hands between a pilot and the buttons: every press and every let-go comes 0..`late` s after he meant it, one press in 1/`miss` is forgotten. Tests use them to look for unkind places, rivals to be human.
var late := 0.2; var miss := 0.08; var rng := RandomNumberGenerator.new(); var now := {}; var want := {}; var todo := []; var order := {}; var t := 0.0
func pass_on(i: Dictionary, dt: float) -> Dictionary:
	t += dt
	for k in ["x", "y", "jump", "thread", "dash", "hit"]:
		if i[k] == want.get(k, 0.0 if k in ["x", "y"] else false): continue
		want[k] = i[k]; if not (i[k] is bool and i[k] and rng.randf() < miss): var at: float = maxf(t + rng.randf() * late, order.get(k, 0.0)); order[k] = at + 0.001; todo.append([at, k, i[k]])      # late, but never in the wrong order
	var o := {"x": 0.0, "y": 0.0, "jump_p": false, "thread_p": false, "dash_p": false, "hit_p": false}
	for q in todo.duplicate():
		if q[0] > t: continue
		todo.erase(q); if q[2] is bool and q[2] and not now.get(q[1], false): o[q[1] + "_p"] = true
		now[q[1]] = q[2]
	for k in ["x", "y"]: o[k] = now.get(k, 0.0)
	for k in ["jump", "thread", "dash", "hit"]: o[k] = now.get(k, false)
	return o
