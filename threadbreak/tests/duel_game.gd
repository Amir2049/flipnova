extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/duel_game.gd : THE DUEL through the real game: title, how hard, the film, the five places by the pilot, the scenes in between, the end, what is kept, the older chapters
var bad := 0; var all := 0; var m
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func wait(s: float) -> void: for i in int(s * 60): await process_frame
func has(id: String) -> bool: return m.menu.items.any(func(q): return q.id == id)
func _initialize() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1.0); var P = m.prefs
	ok(m.kind == "duel" and m.mode == "title" and has("duel") and has("fleet_") and has("skies") and has("road") and not has("duel_on"), "the title shows the duel, its button and the three chapters of before")
	ok(m.w.sky.quiet and m.w.sky.lines.is_empty(), "on the title nobody cuts")
	m.menu.act("duel"); ok(m.menu.screen == "ease", "asked once how hard"); m.menu.act("ease1"); await wait(1.5); ok(m.mode == "play" and m.intro > 0 and m.heaven.filming(), "one press later the film runs"); await wait(4.6); ok(m.place.moon_cut > 0.9, "in the film he cuts the moon"); ok(m.w.sky.him.hp == m.w.sky.him.HP and m.pl.hearts == m.pl.most, "nobody is hurt in it")
	m.skip(); await wait(0.3); ok(m.intro <= 0 and m.clock < 1.0 and not m.w.sky.quiet, "a press skips it, the clock starts then")
	m.pause(); ok(m.menu.screen == "pause" and m.paused, "it can be stopped"); m.menu.act("resume"); await wait(0.2); ok(not m.paused and m.menu.screen == "", "and go on")
	m.auto = true; var n := 0; var low := 99.0; var out := 0; var c0 := 0; var d0 := 0; var dout := 0; var dapart := 0; var fov := Vector2(99, 0); var shots := 0; var was := false; var film := 0; var far := 0.0; var apart := 0; var places := {}
	while m.mode == "play" and n < 200 * 60:
		await process_frame; n += 1; var s = m.w.sky; var at: Vector2 = m.pl.p; var on: bool = m.heaven.filming(); if on and not was: shots += 1
		was = on; if on: film += 1; continue
		places[s.at] = true; if m.pl.dead or m.heaven.blend > 0.0 or m.heaven.near_k > 0.0: continue
		if s.deep.on:      # behind him: he and the other one are looked for in the picture itself
			var z := Vector2(m.get_viewport().get_visible_rect().size); var a: Vector2 = m.cam.unproject_position(Vector3(at.x, at.y, m.weaver.base_z)); d0 += 1; dout += int(a.x < 0 or a.y < 0 or a.x > z.x or a.y > z.y); fov = Vector2(minf(fov.x, m.cam.fov), maxf(fov.y, m.cam.fov)); var b: Vector2 = m.cam.unproject_position(Vector3(s.him.p.x, s.him.p.y, -s.deep.hz - (1.2 if s.deep.k == "fly" else 5.0))); dapart += int(b.x < 0 or b.y < 0 or b.x > z.x or b.y > z.y); continue
		var hh: float = m.cam.position.z * tan(deg_to_rad(18)); c0 += 1; out += int(absf(at.y - m.cam.position.y) > hh or absf(at.x - m.cam.position.x) > hh * 1.78); apart += int(absf(s.him.p.y - m.cam.position.y) > hh or absf(s.him.p.x - m.cam.position.x) > hh * 1.78); low = minf(low, m.cam.position.z); far = maxf(far, m.cam.position.z)
	var k = m.w.sky; ok(m.mode == "win", "the pilot gets through after %.1f s: chain %d, %d clashes, %d lost" % [m.clock, k.best_chain, k.clashes, m.pl.deaths]); ok(places.size() == 5, "all five places were played in"); ok(shots >= 3, "%d scenes on the way, %.1f s of film in %.1f s" % [shots, film / 60.0, n / 60.0]); ok(film / float(n) < 0.45, "more than half of it is his to play: film %.0f %%" % (100.0 * film / n)); ok(d0 > 600 and dout < d0 * 0.01, "in the depth he is in the picture: %d of %d out, eye %.0f to %.0f degrees" % [dout, d0, fov.x, fov.y]); ok(dapart < d0 * 0.08, "and so is SEVER: %d of %d out" % [dapart, d0])
	ok(low > 18.0, "the eye is never nearer than 18 m outside a clash: %.1f to %.1f" % [low, far]); ok(out == 0, "he never leaves the picture: %d of %d" % [out, c0]); ok(apart < c0 * 0.06, "and neither does the other one, but for moments: %d of %d" % [apart, c0])
	m.auto = false; await wait(9.5); ok(m.menu.screen == "skywin" and has("duel") and has("road") and has("leave"), "the end has its own page"); var Q = P.get_script().new(); Q.read(); ok(Q.duel == 2 and Q.duel_chain > 5 and Q.far_duel == 0, "kept: won, chain %d" % Q.duel_chain); ok(Q.times.keys().any(func(q): return str(q).begins_with("duel") and Q.times[q] > 20.0), "and his time")
	m.menu.act("duel"); await wait(2.0); ok(m.mode == "play" and m.w.sky.at == 0 and not m.w.sky.over and m.w.sky.him.hp > 0, "AGAIN: he stands there again"); m.skip(); await wait(0.2)
	m.leave(); await wait(1.5); P.far_duel = 2; m.menu.open("title", false); ok(has("duel_on"), "GO ON when he was on the way"); m.menu.act("duel_on"); await wait(2.0); ok(m.w.sky.at == 2 and m.mode == "play" and m.intro <= 0, "it goes on in the third side")
	m.leave(); await wait(1.5); P.far_fleet = 0; m.menu.act("fleet_"); await wait(2.0); ok(m.kind == "fleet" and m.mode == "play", "the fleet still opens"); m.leave(); await wait(1.5); ok(m.kind == "duel" and m.mode == "title", "and leads back to the duel")
	P.far_fleet = 3; m.menu.act("fleet_"); ok(m.menu.screen == "ships" and has("fleet") and has("fleet_on"), "its page when he has been there"); m.menu.go_back(); m.menu.act("skies"); await wait(2.0); ok(m.kind == "sky" and m.mode == "play", "the sky still opens"); m.leave(); await wait(1.5)
	m.menu.act("road"); m.menu.act("play"); await wait(2.0); ok(m.kind == "beast" and m.mode == "play" and m.heaven == null, "the king's way still opens"); m.leave(); await wait(1.5); ok(m.kind == "duel" and m.mode == "title", "and leads back")
	P.far_duel = 1; m.menu.open("title", false); m.menu.act("duel_on"); await wait(2.0); var y = m.w.sky; m.pl.safe = 9.0; y.cut(y.pieces[3].r.get_center(), Vector2(0, 1), 0.2); await wait(0.7); var gone: bool = not y.pieces[3].on and m.place.chunk_[3].t >= 0.0; m.w.again(1); await wait(0.1); ok(gone and y.pieces[3].on and m.place.chunk_[3].t < 0.0, "a piece that was cut away is seen again when he starts there again")
	print("duel_game: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
