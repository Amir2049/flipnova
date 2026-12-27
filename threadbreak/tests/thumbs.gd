extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/thumbs.gd : two thumbs on the glass, a finger that gets lost, aiming by dragging, buttons he moves, short stops that do not add up
var bad := 0; var all := 0; var m; var H
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func wait(s: float) -> void: for i in int(s * 60): await process_frame
func touch(id: int, at: Vector2, on: bool) -> void: var e := InputEventScreenTouch.new(); e.index = id; e.position = at; e.pressed = on; m._input(e)
func drag(id: int, at: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = id; e.position = at; m._input(e)
func _initialize() -> void:
	m = load("res://main.tscn").instantiate(); root.add_child(m); await wait(1.0); var P = m.prefs; H = m.hud; P.off = true; P.ease = 0; P.lesson = true; H.touch = true
	m.beast_now(1); await wait(2.0); H.layout(); var b: Dictionary = H.btn; m.pl.numb = true; var u: float = H.size.y / 720.0; ok(m.mode == "play", "he plays")
	# two thumbs at once, one of them is lost
	var x0: float = m.pl.p.x; touch(0, Vector2(160 * u, H.size.y - 150 * u), true); drag(0, Vector2(250 * u, H.size.y - 150 * u)); await wait(0.3); touch(1, b.jump.c, true); await wait(0.05); ok(m.pl.p.x > x0 + 0.5 and not m.pl.ground, "left thumb runs while the right one jumps"); touch(1, b.jump.c, false)
	m._let_all_go(); var i: Dictionary = m._ask() if m.has_method("_ask") else {}; ok(H.down.values().all(func(q): return not q) and H.stick == Vector2.ZERO and H.pull_f == -1, "the glass is lost: nothing stays pressed"); touch(0, Vector2.ZERO, false)
	# THREAD by dragging: pull to the ring, let go, he hangs without a finger; the next press lets go
	P.drag = true; var w = m.w; m.pl.spawn(w.checks[1]); var q = w.anchor(m.pl.p.x - 4.0, m.pl.p.y + 6.0); var q2 = w.anchor(m.pl.p.x + 4.0, m.pl.p.y + 6.0); await wait(0.3); var c: Vector2 = b.thread.c
	touch(2, c, true); drag(2, c + Vector2(-60, -75) * u); await wait(0.15); ok(m.pl.a == null and m.pl.aim == q, "pulled up and left: that ring lights up, nothing is thrown yet"); drag(2, c + Vector2(60, -75) * u); await wait(0.15); ok(m.pl.aim == q2, "pulled right: the other one")
	drag(2, c + Vector2(4, 90) * u); await wait(0.1); touch(2, c, false); await wait(0.3); ok(m.pl.a == null, "pulled down: no throw"); touch(2, c, true); drag(2, c + Vector2(-60, -75) * u); await wait(0.1); touch(2, c, false); await wait(0.25); ok(m.pl.a == q, "let go: the thread is there, no finger holds it"); touch(2, c, true); touch(2, c, false); await wait(0.1); ok(m.pl.a == null, "the next press lets go")
	P.drag = false; m._let_all_go()
	# a ring behind a wall is not offered, one that goes while the thread flies takes nothing with it
	m.pl.spawn(w.checks[1]); q.on = false; q2.on = false; await wait(0.2); var wall = w.box(m.pl.p.x + 1.4, m.pl.p.x + 1.8, m.pl.p.y - 2, m.pl.p.y + 9); q2.on = true; await wait(0.1); ok(m.pl.aim != q2, "behind a wall it is not offered"); wall.on = false
	touch(2, c, true); await wait(0.05); q2.on = false; await wait(0.1); ok(m.pl.a != q2, "the ring goes while he hangs: he flies on"); touch(2, c, false)
	# the buttons are his
	m.pause(); m.menu.open("settings"); await wait(0.2); m.menu.act("feel"); await wait(0.2); ok(m.menu.items.any(func(e): return e.id == "arrange"), "MOVE THE BUTTONS is there on a phone"); m.menu.act("arrange"); await wait(0.4); var j: Vector2 = b.jump.c; H.layout(); j = H.btn.jump.c
	var d0: Vector2 = H.btn.dash.c; touch(0, d0, true); drag(0, d0 + Vector2(-30, -60) * u); touch(0, d0, false); await wait(0.1); ok(H.btn.dash.c.distance_to(d0 + Vector2(-30, -60) * u) < 2.0, "DASH lies where he put it"); j = H.btn.jump.c; touch(0, j, true); drag(0, H.btn.thread.c); touch(0, j, false); ok(H.btn.jump.c.distance_to(H.btn.thread.c) > H.btn.jump.r + H.btn.thread.r, "never on another one"); touch(0, H.btn.jump.c, true); drag(0, Vector2(-500, 3000)); touch(0, j, false); ok(H.btn.jump.c.x > H.size.x * 0.5 and H.btn.jump.c.y < H.size.y, "never out of the picture"); m.menu.act("spots"); ok(P.spots.is_empty(), "AS BEFORE puts them back"); H.layout()
	m.menu.close(); m.resume(); await wait(0.3)
	# short stops: one for a group, none if he wants none
	m._rest = 9.0; m.stop = 0.066; var n := 0; for k in 30: await process_frame; if m.stop > 0: n += 1; m.stop = maxf(m.stop, 0.0); if k == 6: m.stop = 0.05
	ok(n <= 6, "two hits within a moment are one stop (%d frames)" % n); m._rest = 9.0; P.holds = false; m.stop = 0.1; await process_frame; await process_frame; ok(m.stop <= 0, "switched off: none"); P.holds = true
	P.zooms = false; m.slow = 0.3; await process_frame; await process_frame; ok(m.slow == 1.0 and m.mag == 1.0, "no zoom, no slow motion"); P.zooms = true
	print("thumbs: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
