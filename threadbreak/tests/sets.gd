extends SceneTree
# GODOT --headless --path . -s tests/sets.gd -- PART OF : every set of missing parts (64), a whole fight each: can it still be beaten, does it still fight. A set lost once is tried with two more seeds
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Parts := preload("res://sim/parts.gd")
func fight(m: int, s: int) -> Array:
	var w := World.new(); w.build(); var p := Player.new(); p.w = w; w.me = p; var b := Boss.new(); b.setup(w, p, s); b.x = 205; b.on = true; b.horn.on = true; b.st = "think"; p.spawn(Vector2(190, 4)); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = 0.2; pi.rng.seed = s; pi.style = "mix"
	var keys: Array = Parts.ALL.keys()
	for n in keys.size():
		if m & (1 << n): b.parts.wear(keys[n], 999.0, false); b.parts.tear(keys[n], "test")
	b.st = "think"
	var t := 0.0; var did := {}
	while t < 130 and not p.dead and b.hp > 0: p.tick(pi.input(T.DT), T.DT); b.tick(T.DT); w.tick(T.DT); w.events.clear(); did[b.st] = 1; t += T.DT
	return [b.hp <= 0, t, did.size()]
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var part := int(a[0]); var of := int(a[1]); var won := 0; var all := 0; var never := []; var first := 0
	for m in 64:
		if m % of != part: continue
		all += 1; var r := []; for s in 3: r = fight(m, 11 + s + m); first += int(r[0] and s == 0); if r[0]: break
		if r[0]: won += 1
		else: never.append(m)
	print("sets: %d of %d can be beaten, %d of them at the first try, never: %s" % [won, all, first, str(never)]); quit()
