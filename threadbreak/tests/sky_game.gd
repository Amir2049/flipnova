extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/sky_game.gd : THE STOLEN SKY through the real game: title, how hard, the story, all the way by the pilot, the end, what is kept
var bad := 0; var all := 0; var m
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func wait(s: float) -> void: for i in int(s * 60): await process_frame
func has(id: String) -> bool: return m.menu.items.any(func(q): return q.id == id)
func _initialize() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1.0); var P = m.prefs
	ok(m.mode == "title" and has("skies") and has("road"), "the title has its button and the king's")
	m.menu.act("road"); ok(m.menu.screen == "road" and has("play") and has("hall"), "the king's way hangs behind his button"); m.menu.go_back(); ok(m.menu.screen == "title", "back is the title")
	m.menu.act("skies"); ok(m.menu.screen == "ease", "asked once how hard"); m.menu.act("ease1"); await wait(1.5); ok(m.mode == "play" and m.intro > 0 and m.pl.p.x < 0, "one press later the story runs"); ok(m.w.sky.lit() == 0, "no star is lit")
	m.skip(); await wait(0.3); ok(m.intro <= 0 and m.clock < 1.0, "a press skips it, the clock starts then")
	m.pause(); ok(m.menu.screen == "pause" and m.paused, "it can be stopped"); m.menu.act("resume"); await wait(0.2); ok(not m.paused and m.menu.screen == "", "and go on")
	m.auto = true; var n := 0; var low := 99.0; var out := 0; var c0 := 0
	while m.mode == "play" and n < 150 * 60:
		await process_frame; n += 1; var at: Vector2 = m.pl.p; var hh: float = m.cam.position.z * tan(deg_to_rad(18)); if not m.pl.dead and m.intro <= 0: c0 += 1; out += int(absf(at.y - m.cam.position.y) > hh); low = minf(low, m.cam.position.z)
	ok(m.mode == "win", "the pilot frees the sky after %.1f s, %d stars, %d falls" % [m.clock, m.w.sky.lit(), m.pl.deaths]); ok(low > 20.0, "the eye never nearer than 20 m: %.1f" % low); ok(out == 0, "he never leaves the picture above or below: %d of %d" % [out, c0])
	m.auto = false; await wait(9.0); ok(m.menu.screen == "skywin" and has("sky") and has("road") and has("leave"), "the end has its own page"); var Q = P.get_script().new(); Q.read(); ok(Q.sky == 2 and Q.sky_lit > 5 and Q.far_sky == 0, "kept: freed, %d stars" % Q.sky_lit); ok(float(Q.times.get("sky0", 0.0)) > 30.0, "and his time")
	m.menu.act("sky"); await wait(2.0); ok(m.mode == "play" and m.w.sky.lit() == 0 and not m.w.sky.over, "AGAIN: the sky is dark again"); m.skip(); await wait(0.2)
	m.leave(); await wait(1.5); P.far_sky = 5; m.menu.open("title", false); m.menu.act("skies"); ok(m.menu.screen == "skies" and has("sky_on") and has("sky"), "GO ON when he was on the way"); m.menu.act("sky_on"); await wait(2.0); ok(m.pl.p.x > 600 and m.mode == "play" and m.intro <= 0, "it goes on from the whale")
	m.leave(); await wait(1.5); m.menu.act("play"); await wait(2.0); ok(m.kind == "beast" and m.mode == "play" and m.heaven == null, "the king's way still opens"); m.leave(); await wait(1.5); ok(m.heaven != null and m.mode == "title", "and leads back to the title")
	print("sky_game: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
