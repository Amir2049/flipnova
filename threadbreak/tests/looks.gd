extends SceneTree
# DRAWN AS in the pause, once round all of them: he stays at his lamp, the pause stays, iron gives him his own cloth back, and the game goes on after it
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/looks.gd
var bad := 0; var n := 0
func ok(b: bool, what: String) -> void: n += 1; bad += int(not b); print("ok   " if b else "FAIL ", what)
func _init() -> void:
	await process_frame; var m = load("res://main.tscn").instantiate(); root.add_child(m); for i in 20: await process_frame
	m.prefs.off = false; m.prefs.ease = 1; m.prefs.art = m.ARTS.size() - 1; m.relook(); m.beast_now(5); for i in 90: await process_frame
	var lamp: Vector2 = m.w.checks[5]; ok(m.art == null, "iron: nothing is drawn over it"); m.pause()
	for k in m.ARTS.size():
		m.menu.act("art"); for i in 15: await process_frame
		var name_: String = m.ARTS[m.prefs.art]; var file: String = m.weaver.mats[0].shader.resource_path.get_file(); ok((m.art != null) == (name_ != "IRON") and file == {"IRON": "cloth.gdshader", "CINEMATIC": "cine.gdshader"}.get(name_, "art.gdshader") and m.paused and m.menu.screen == "pause" and absf(m.pl.p.x - lamp.x) < 2.0, "%s: his cloth is %s, still paused, at his lamp" % [name_, file])
	m.menu.act("resume"); var c: float = m.clock; for i in 60: await process_frame
	ok(m.mode == "play" and m.clock > c + 0.5, "and the game goes on")
	# CINEMATIC: what flashes keeps to three times a second at most, FLASHES and STREAKS are obeyed, and nothing of it touches him
	m.prefs.art = m.ARTS.size() - 2; m.relook(); m.resume(); for i in 15: await process_frame
	var q = m.art.cine; ok(m.ARTS[m.prefs.art] == "CINEMATIC" and q != null, "CINEMATIC has its own effects"); var n_ := 0; var at: Vector2 = m.pl.p; var v: Vector2 = m.pl.v
	for i in 60: var had: float = q.star; q.event({"type": "guard", "p": m.pl.p}); n_ += int(q.star > had); await process_frame
	ok(n_ >= 2 and n_ <= 3, "a blow every picture for a second: %d stars" % n_); ok(m.pl.p.distance_to(at) < 0.5, "he stands where he stood")
	for i in 40: await process_frame
	m.prefs.flash = false; q.event({"type": "guard", "p": m.pl.p}); ok(q.star == 0, "FLASHES OFF: no star"); m.prefs.streaks = false; q.event({"type": "swing", "id": "lash", "d": Vector2.RIGHT}); for i in 4: await process_frame
	ok(q.strokes.all(func(s): return not s.n.visible) and q.speed == 0, "STREAKS OFF: no stroke, no lines")
	m.pause(); m.menu.act("art"); for i in 10: await process_frame
	ok(m.ARTS[m.prefs.art] == "IRON" and m.weaver.mats[0].next_pass == null, "after it iron has nothing of it left")
	print("looks: %d of %d passed" % [n - bad, n]); quit(int(bad > 0))
