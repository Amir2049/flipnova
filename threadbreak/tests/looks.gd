extends SceneTree
# DRAWN AS in the pause, five times round: he stays at his lamp, the pause stays, iron gives him his own cloth back, and the game goes on after it
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/looks.gd
var bad := 0; var n := 0
func ok(b: bool, what: String) -> void: n += 1; bad += int(not b); print("ok   " if b else "FAIL ", what)
func _init() -> void:
	await process_frame; var m = load("res://main.tscn").instantiate(); root.add_child(m); for i in 20: await process_frame
	m.prefs.off = false; m.prefs.ease = 1; m.prefs.art = 4; m.relook(); m.beast_now(5); for i in 90: await process_frame
	var lamp: Vector2 = m.w.checks[5]; ok(m.art == null, "iron: nothing is drawn over it"); m.pause()
	for k in 5:
		m.menu.act("art"); for i in 15: await process_frame
		var name_: String = m.ARTS[m.prefs.art]; var file: String = m.weaver.mats[0].shader.resource_path.get_file(); ok((m.art != null) == (name_ != "IRON") and file == ("cloth.gdshader" if name_ == "IRON" else "art.gdshader") and m.paused and m.menu.screen == "pause" and absf(m.pl.p.x - lamp.x) < 2.0, "%s: his cloth is %s, still paused, at his lamp" % [name_, file])
	m.menu.act("resume"); var c: float = m.clock; for i in 60: await process_frame
	ok(m.mode == "play" and m.clock > c + 0.5, "and the game goes on"); print("looks: %d of %d passed" % [n - bad, n]); quit(int(bad > 0))
