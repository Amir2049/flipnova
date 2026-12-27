extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/start.gd -- --steps : somebody opens it for the first time. Is he asked once how hard, does he play at once, do the first steps go out, is it kept?
var bad := 0; var all := 0; var m
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func wait(s: float) -> void: for i in int(s * 60): await process_frame
func has(id: String) -> bool: return m.menu.items.any(func(q): return q.id == id)
func _initialize() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1.0); var P = m.prefs
	ok(P.ease == -1 and not P.lesson and not P.off, "a fresh player, his things are kept")
	ok(not has("ease"), "nothing about it on the title before he was asked")
	m.menu.act("play"); ok(m.menu.screen == "ease" and has("ease0") and has("ease1") and has("ease2"), "PLAY asks how hard"); await wait(0.1); ok(m.menu.items[m.menu.focus].id == "ease1", "FAIR has the focus")
	m.menu.act("ease0"); await wait(2.0); ok(m.mode == "play" and m.menu.screen == "" and P.ease == 0, "one press later he plays")
	ok(m.w.ease == 0 and m.pl.most == 6 and m.pl.hearts == 6, "CALM: six knots"); ok(m.steps().size() == 5, "five first steps on top")
	var h0: int = m.pl.hearts; m.ease_to(2); ok(m.pl.most == 3 and m.pl.hearts == 3 and h0 == 6, "FIERCE in the pause: three"); m.ease_to(0); ok(m._race_of().ends_with("c"), "the time counts for the gentlest"); m.pl.hearts = 6
	m.auto = true; var at := {}
	for i in 130 * 60:
		await process_frame
		for k in m.step_pop: if not at.has(k): at[k] = i / 60.0; print("     ", k, " %.1f s" % at[k])
		if at.size() == 5: break
	ok(at.size() == 5, "all five go out by playing"); await wait(0.2); ok(m.steps_t > 0, "then the strip goes away")
	m.auto = false; var Q = P.get_script().new(); Q.read(); ok(Q.ease == 0 and Q.known.get("move", 0) > 0, "kept for next time")
	m.leave(); await wait(1.5); ok(m.menu.screen == "title" and has("ease"), "now HOW HARD hangs under PLAY")
	P.ease = -1; P.crowns = 1; m.menu.act("hall"); ok(m.menu.screen == "ease", "an old player is asked too"); m.menu.act("ease1"); ok(m.menu.screen == "kings", "and goes on to where he wanted"); m.menu.go_back(); ok(m.menu.screen == "title", "back is the title")
	P.crowns = 0; P.lesson = false; m.menu.act("hall"); await wait(2.0); ok(m.mode == "play" and m.pl.check == m.w.hall() - 1, "a first-timer who goes straight to the king meets two puppets first")
	m.leave(); await wait(1.5); P.lesson = true; m.menu.act("hall"); await wait(2.0); ok(m.pl.check == m.w.hall(), "who knows them stands before him at once")
	print("start: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
