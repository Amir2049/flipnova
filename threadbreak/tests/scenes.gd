extends SceneTree
# SIX THINGS THAT CAN COME OUT OF THE RULES (docs/CHAIN_REACTIONS.md), done with the four buttons against the beast as it is: nobody moves a thing by hand after the start.
# godot --headless --path . -s tests/scenes.gd                 : plays the button presses kept in tests/scenes/*.json again and checks every step
# godot --headless --path . -s tests/scenes.gd -- find 2 60 7  : looks for the presses of scene 2 for 60 s (seed 7) and keeps them. They come from a search, not from a person.
# After a change of the rules the old presses may lead elsewhere: find them again. That a scene CAN be done is what this shows, not that people do it.
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Parts := preload("res://sim/parts.gd")
const NAMES := ["ARMOUR PULLED OFF, STOOD ON, HIT FROM ABOVE", "WHEEL PULLED OFF BY ITS OWN CHARGE, ROLLS ON A SWITCH", "UP WITH THE LIFT, SWING, PERFECT RELEASE, HIT", "ON A THREAD OVER THE CHARGE, AWAY, RING, HIT", "BOLT STOPPED BY ITS ARMOUR, AWAY ON THE THREAD", "CHARGE STOLEN, SAVED, RING, AIR BLOW, BOUNCE, RING, SPENT IN THE LAST BLOW"]
var w; var p; var b; var pilot; var mem := {}; var last := {}
func start(k: int) -> void:
	w = World.new(); w.build(); p = Player.new(); p.w = w; w.me = p; b = Boss.new(); b.setup(w, p, 3 + k); p.spawn(Vector2(182, 4)); b.reset([0, 1, 1, 1, 2, 1][k]); b.on = true; b.horn.on = true; b.st = "think"; b.t = 0; b.fight_t = 20.0; pilot = Pilot.new(); pilot.w = w; pilot.pl = p; pilot.b = b; pilot.react = 0.12; mem = {}; last = {}
	match k:      # what an earlier part of the fight has left behind
		0: b.parts.wear("armour", 999.0, false)
		1: b.parts.wear("wheel_b", 999.0, false)
		3: b.over_cd = 0.0
		4: b.parts.wear("armour", 999.0, false); b.parts.tear("armour", "blow"); b.stg = 0; b.st = "think"
	w.events.clear()
func tick(i: Dictionary) -> Array:
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i[k] and not last.get(k, false)
	last = i.duplicate(); p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); var ev: Array = w.events; w.events = []; return ev
func is_grip(e: Dictionary, k: String) -> bool: return w.ties.lines.any(func(l): return b.grips[k] in [l.a, l.b])
func deck() -> bool: return p.ground and w.ties.things.any(func(t): return t.kind == "armour" and t.deck == p.ground_s)
func under() -> bool: return b.st == "charge" and absf(b.x - p.p.x) < 4.0 and p.p.y - T.HY > b.y + 2.0
const BLOWS := ["lash", "twin", "cross", "heavy", "rise", "air", "orbit", "bounce", "grapple", "sling", "counter", "break"]
## has step n of scene k just happened?
func step(k: int, n: int, ev: Array) -> bool:
	for e in ev:
		if e.type == "steal": mem["steal"] = true
		if e.type == "blocked": mem["blocked"] = true
	match [k, n]:
		[0, 0]: return is_grip({}, "armour")
		[0, 1]: return ev.any(func(e): return e.type == "part_off" and e.k == "armour")
		[0, 2]: return deck()
		[0, 3]: return ev.any(func(e): return e.type == "boss_hit" and e.why in BLOWS and p.p.y > e.p.y)
		[1, 0]: return is_grip({}, "wheel_b")
		[1, 1]: return b.st == "charge" and is_grip({}, "wheel_b")
		[1, 2]: return ev.any(func(e): return e.type == "part_off" and e.k == "wheel_b" and e.why == "thread")
		[1, 3]: return ev.any(func(e): return e.type == "gear" and e.why != "him")
		[2, 0]: return ev.any(func(e): return e.type == "gear" and e.why == "him")
		[2, 1]: return p.ground and w.gear.lifts.any(func(l): return l.s == p.ground_s and l.s.d.y > 0.01)
		[2, 2]: return ev.any(func(e): return e.type == "catch")
		[2, 3]: return ev.any(func(e): return e.type == "let_go" and e.tier == 3)
		[2, 4]: return ev.any(func(e): return e.type == "boss_hit" and e.why in BLOWS)
		[3, 0]: return p.line != null
		[3, 1]: return p.line != null and under()
		[3, 2]: return p.line == null and p.v.y > 3
		[3, 3]: return ev.any(func(e): return e.type == "catch")
		[3, 4]: return ev.any(func(e): return e.type == "boss_hit" and e.why in BLOWS)
		[4, 0]: return ev.any(func(e): return e.type == "blocked")
		[4, 1]: return deck() or ev.any(func(e): return e.type == "tie" or e.type == "take")
		[4, 2]: return ev.any(func(e): return e.type in ["catch", "zip"])
		[4, 3]: return ev.any(func(e): return e.type == "boss_hit" and e.why in BLOWS)
		[5, 0]: return mem.has("steal") and p.bank > 20
		[5, 1]: return ev.any(func(e): return e.type == "catch")
		[5, 2]: return not p.ground and ev.any(func(e): return e.type == "boss_hit" and e.why in ["air", "orbit", "grapple"])
		[5, 3]: return ev.any(func(e): return e.type == "boss_hit" and e.why == "bounce")
		[5, 4]: return ev.any(func(e): return e.type == "catch")
		[5, 5]: return b.st == "stagger"
		[5, 6]: return ev.any(func(e): return e.type == "finish") and p.bank < 5 or ev.any(func(e): return e.type == "spend") and b.fin
	return false
const STEPS := [4, 4, 5, 5, 4, 7]
func pack(i: Dictionary) -> int: return int(i.x + 1) + 3 * int(signf(i.y) + 1) + 9 * int(i.jump) + 18 * int(i.thread) + 36 * int(i.dash) + 72 * int(i.hit)
func unpack(c: int) -> Dictionary: return {"x": c % 3 - 1.0, "y": (c / 3) % 3 - 1.0, "jump": (c / 9) % 2 == 1, "thread": (c / 18) % 2 == 1, "dash": (c / 36) % 2 == 1, "hit": (c / 72) % 2 == 1}
func _init() -> void:
	var a := OS.get_cmdline_user_args(); if a.size() > 1 and a[0] == "find": find(int(a[1]), float(a[2]) if a.size() > 2 else 60.0, int(a[3]) if a.size() > 3 else 1); return
	var bad := 0
	for k in 6:
		var f := FileAccess.open("res://tests/scenes/%d.json" % k, FileAccess.READ); if f == null: print("FAIL %d %s: no presses kept" % [k + 1, NAMES[k]]); bad += 1; continue
		var l: Array = JSON.parse_string(f.get_as_text()).keys; start(k); var n := 0; var t := 0; var at := []; var presses := 0; var was := 0
		for q in l:
			if int(q[0]) != was: presses += 1; was = int(q[0])
			for j in int(q[1]): t += 1; var ev := tick(unpack(int(q[0]))); if n < STEPS[k] and step(k, n, ev): n += 1; at.append(snappedf(t * T.DT, 0.1))
		var good: bool = n == STEPS[k] and not p.dead; bad += int(not good); print("%s %d %s: %d of %d steps at %s s, %d changes of the buttons, %d hearts left" % ["ok  " if good else "FAIL", k + 1, NAMES[k], n, STEPS[k], str(at), presses, p.hearts])
	print("scenes: %d of 6" % (6 - bad)); quit(1 if bad else 0)
## step by step: from the shortest ways to step n that were found, random presses (and now and then the pilot of the tests) until step n + 1 happens
func find(k: int, secs: float, seed_: int) -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = seed_; var t0 := Time.get_ticks_msec(); var best := [[PackedInt32Array()]]; var runs := 0; var top := 0; for n in STEPS[k]: best.append([])
	while Time.get_ticks_msec() - t0 < secs * 1000 and best[STEPS[k]].is_empty():
		var n := top if rng.randf() < 0.7 else rng.randi_range(0, top); var from: PackedInt32Array = best[n][rng.randi() % best[n].size()]; start(k); pilot.rng.seed = rng.randi(); var got := 0; var log_ := PackedInt32Array(); runs += 1
		for c in from: var ev := tick(unpack(c)); log_.append(c); if got < n and step(k, got, ev): got += 1
		if got < n or p.dead: continue
		var left := 0; var i := {}; var led := false; var mark := log_.size(); pilot.style = ["weave", "thread", "air", "mix"][rng.randi() % 4]; pilot.last = last.duplicate()
		while log_.size() - mark < (1200 if k == 1 else 720) and not p.dead:
			if left <= 0:
				left = rng.randi_range(3, 45); led = rng.randf() < (0.55 if k in [3, 5] else 0.35); var s := rng.randf()
				i = {"x": rng.randi_range(-1, 1), "y": 0.0 if s < 0.5 else 1.0 if s < 0.7 else -1.0, "jump": rng.randf() < 0.35, "thread": rng.randf() < 0.5, "dash": rng.randf() < 0.12, "hit": rng.randf() < 0.25}
			left -= 1; var c := pack(pilot.input(T.DT) if led else i); var ev := tick(unpack(c)); log_.append(c); pilot.last = last.duplicate()
			if step(k, got, ev):
				got += 1; best[got].append(log_.duplicate()); best[got].sort_custom(func(x, y): return x.size() < y.size()); if best[got].size() > 12: best[got].pop_back()
				if got > top: top = got; print("scene %d step %d of %d after %d runs, %.1f s of play" % [k + 1, got, STEPS[k], runs, log_.size() * T.DT])
				mark = log_.size(); if got == STEPS[k]: break
	if best[STEPS[k]].is_empty(): print("scene %d: only %d of %d steps in %d runs" % [k + 1, top, STEPS[k], runs]); quit(1); return
	var l := []
	for c in best[STEPS[k]][0]:
		if l.is_empty() or l[-1][0] != c: l.append([c, 0])
		l[-1][1] += 1
	DirAccess.make_dir_recursive_absolute("res://tests/scenes"); var f := FileAccess.open("res://tests/scenes/%d.json" % k, FileAccess.WRITE); f.store_string(JSON.stringify({"scene": NAMES[k], "found_by": "random search, not a person", "keys": l})); f.close(); print("scene %d kept: %.1f s" % [k + 1, best[STEPS[k]][0].size() * T.DT]); quit(0)
