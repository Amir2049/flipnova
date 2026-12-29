extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/fleet_game.gd : BURN HIS FLEET through the real game: title, how hard, the film, all five ships by the pilot, the shots in between, the end, what is kept
var bad := 0; var all := 0; var m
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func wait(s: float) -> void: for i in int(s * 60): await process_frame
func has(id: String) -> bool: return m.menu.items.any(func(q): return q.id == id)
func _initialize() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1.0); var P = m.prefs
	ok(m.kind == "fleet" and m.mode == "title" and has("fleet") and has("skies") and has("road") and not has("fleet_on"), "the title shows the fleet, its button, the sky's and the king's")
	m.menu.act("fleet"); ok(m.menu.screen == "ease", "asked once how hard"); m.menu.act("ease1"); await wait(1.5); ok(m.mode == "play" and m.intro > 0 and m.pl.p.x < 0 and m.heaven.filming(), "one press later the film runs"); ok(m.w.sky.sunk == 0, "all five sail")
	m.skip(); await wait(0.3); ok(m.intro <= 0 and m.clock < 1.0, "a press skips it, the clock starts then")
	m.pause(); ok(m.menu.screen == "pause" and m.paused, "it can be stopped"); m.menu.act("resume"); await wait(0.2); ok(not m.paused and m.menu.screen == "", "and go on")
	m.auto = true; var n := 0; var low := 99.0; var out := 0; var c0 := 0; var shots := 0; var was := false; var film := 0; var far := 0.0
	while m.mode == "play" and n < 170 * 60:
		await process_frame; n += 1; var at: Vector2 = m.pl.p; var on: bool = m.heaven.filming(); if on and not was: shots += 1
		was = on; if on: film += 1; continue
		if m.pl.dead or m.heaven.blend > 0.0: continue
		var hh: float = m.cam.position.z * tan(deg_to_rad(18)); c0 += 1; out += int(absf(at.y - m.cam.position.y) > hh); low = minf(low, m.cam.position.z); far = maxf(far, m.cam.position.z)
	ok(m.mode == "win", "the pilot burns the fleet after %.1f s: %d sunk, %d felled, chain %d, %d lost" % [m.clock, m.w.sky.sunk, m.w.sky.felled, m.w.sky.best_chain, m.pl.deaths]); ok(shots >= 4, "%d shots on the way, %.1f s of film in %.1f s" % [shots, film / 60.0, n / 60.0]); ok(film / float(n) < 0.35, "most of it is his to play")
	ok(low > 20.0, "the eye never nearer than 20 m while he plays: %.1f to %.1f" % [low, far]); ok(out == 0, "he never leaves the picture above or below: %d of %d" % [out, c0])
	m.auto = false; await wait(9.0); ok(m.menu.screen == "skywin" and has("fleet") and has("road") and has("leave"), "the end has its own page"); var Q = P.get_script().new(); Q.read(); ok(Q.fleet == 2 and Q.fleet_chain > 10 and Q.far_fleet == 0, "kept: burnt, chain %d" % Q.fleet_chain); ok(Q.times.keys().any(func(k): return str(k).begins_with("fleet") and Q.times[k] > 20.0), "and his time")
	m.menu.act("fleet"); await wait(2.0); ok(m.mode == "play" and m.w.sky.sunk == 0 and not m.w.sky.over, "AGAIN: the fleet is back"); m.skip(); await wait(0.2)
	m.leave(); await wait(1.5); P.far_fleet = 3; m.menu.open("title", false); ok(has("fleet_on"), "GO ON when he was on the way"); m.menu.act("fleet_on"); await wait(2.0); ok(m.pl.p.x > 280 and m.mode == "play" and m.intro <= 0 and m.w.sky.ships[1].gone, "it goes on from the burning one")
	m.leave(); await wait(1.5); m.menu.act("skies"); await wait(2.0); ok(m.kind == "sky" and m.mode == "play", "the sky still opens"); m.leave(); await wait(1.5)
	m.menu.act("road"); m.menu.act("play"); await wait(2.0); ok(m.kind == "beast" and m.mode == "play" and m.heaven == null, "the king's way still opens"); m.leave(); await wait(1.5); ok(m.kind == "fleet" and m.mode == "title", "and leads back to the fleet")
	print("fleet_game: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
