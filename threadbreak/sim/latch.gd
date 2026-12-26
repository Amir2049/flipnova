extends RefCounted
# THREAD without holding it: one press takes it, the next one (or JUMP) lets go. For hands that cannot hold a button. Stands between the buttons and the rules, the rules know nothing about it.
const PATIENCE := 0.6       # nothing caught for so long: it is off again
var on := false; var had := false; var t := 0.0
func clear() -> void: on = false; had = false; t = 0.0
func pass_on(i: Dictionary, caught: bool, dt: float) -> Dictionary:
	if i.thread_p:
		if on: clear(); i.thread_p = false
		else: on = true; had = false; t = 0.0
	elif on:
		t = 0.0 if caught else t + dt
		if had and not caught or t > PATIENCE or i.jump_p and caught: clear()
		else: had = had or caught
	i.thread = on; return i
