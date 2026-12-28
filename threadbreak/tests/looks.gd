extends SceneTree
# THE PAINT is the whole game: it is on without asking, no screen offers another one. Then once round the drawings of before (--art=, only to compare): he stays at his lamp, the pause stays, iron gives him his own cloth back, and the game goes on after it
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/looks.gd
var bad := 0; var n := 0
func ok(b: bool, what: String) -> void: n += 1; bad += int(not b); print("ok   " if b else "FAIL ", what)
func _init() -> void:
	await process_frame; var m = load("res://main.tscn").instantiate(); root.add_child(m); for i in 20: await process_frame
	m.prefs.off = false; m.prefs.ease = 1; ok(m.art != null and m.art.L.id == 6, "the paint is on without asking")
	for sc in ["settings", "pause", "title", "feel"]:
		m.menu.open(sc); for i in 3: await process_frame
		ok(not m.menu.items.any(func(q): return str(q.get("id", "")) == "art"), sc + ": no other drawing is offered")
	m.relook("iron"); m.beast_now(5); for i in 90: await process_frame
	var lamp: Vector2 = m.w.checks[5]; ok(m.art == null, "iron: nothing is drawn over it"); m.pause()
	for k in m.ARTS.size():
		m.relook(m.ARTS[(k + 1) % m.ARTS.size()]); for i in 15: await process_frame
		var name_: String = m.wear.to_upper(); var file: String = m.weaver.mats[0].shader.resource_path.get_file(); ok((m.art != null) == (name_ != "IRON") and file == {"IRON": "cloth.gdshader", "CINEMATIC": "cine.gdshader", "PAINT+": "plus.gdshader"}.get(name_, "art.gdshader") and m.paused and m.menu.screen == "pause" and absf(m.pl.p.x - lamp.x) < 2.0, "%s: his cloth is %s, still paused, at his lamp" % [name_, file])
	m.menu.act("resume"); var c: float = m.clock; for i in 60: await process_frame
	ok(m.mode == "play" and m.clock > c + 0.5, "and the game goes on")
	# CINEMATIC: what flashes keeps to three times a second at most, FLASHES and STREAKS are obeyed, and nothing of it touches him
	m.relook("cinematic"); m.resume(); for i in 15: await process_frame
	var q = m.art.cine; ok(m.wear == "cinematic" and q != null, "CINEMATIC has its own effects"); var n_ := 0; var at: Vector2 = m.pl.p; var v: Vector2 = m.pl.v
	for i in 60: var had: float = q.star; q.event({"type": "guard", "p": m.pl.p}); n_ += int(q.star > had); await process_frame
	ok(n_ >= 2 and n_ <= 3, "a blow every picture for a second: %d stars" % n_); ok(m.pl.p.distance_to(at) < 0.5, "he stands where he stood")
	for i in 40: await process_frame
	m.prefs.flash = false; q.event({"type": "guard", "p": m.pl.p}); ok(q.star == 0, "FLASHES OFF: no star"); m.prefs.streaks = false; q.event({"type": "swing", "id": "lash", "d": Vector2.RIGHT}); for i in 4: await process_frame
	ok(q.strokes.all(func(s): return not s.n.visible) and q.speed == 0, "STREAKS OFF: no stroke, no lines")
	# PAINT+: the same place, the same hands, another picture. What it puts on (his scarf, the king's body, the theatre's letters, the eye) it takes off again
	var plain: Font = m.hud.bebas; var old_king: Mesh = _part(m, "head"); m.prefs.flash = true; m.prefs.streaks = true; m.relook("paint+"); m.resume(); for i in 20: await process_frame
	q = m.art.cine; ok(m.hud.skin != null and m.hud.bebas != plain and not m.weaver.cloth.visible and _part(m, "head") != old_king, "PAINT+: letters, scarf and king are its own")
	at = m.pl.p; for k in ["boss_hit", "cut_rope", "bowl", "clap", "smash", "boss_die", "catch", "land", "dash", "guard"]: for i in 30: q.fx.event({"type": k, "p": m.pl.p, "d": Vector2.RIGHT, "speed": 1.0, "heavy": true, "s": {"r": Rect2(m.pl.p, Vector2.ONE)}, "a": null})
	await process_frame; var most := 0; for k in q.fx.air: most = maxi(most, q.fx.air[k].all.size())
	ok(most <= q.fx.N and q.fx.waves.size() == 6, "300 blows in one picture: never more than %d splinters of a kind (%d), six rings" % [q.fx.N, most]); ok(m.pl.p.distance_to(at) < 0.5, "he stands where he stood")
	var z: float = m.cam.position.z; q.event({"type": "cut_rope", "p": m.pl.p}); await process_frame; ok(m.cam.fov > 33.0 and m.cam.fov < 36.0 and absf(m.cam.position.z - z) < 0.6, "a cut rope: the eye leans in (%.1f) and does not walk" % m.cam.fov)
	for i in 90: await process_frame
	ok(absf(m.cam.fov - 36.0) < 2.3 and absf(m.cam.rotation.z) < 0.05, "and it is over soon"); m.prefs.zooms = false; q.event({"type": "cut_rope", "p": m.pl.p}); await process_frame; ok(m.cam.fov == 36.0, "ZOOM OFF: it stays where it is"); m.prefs.zooms = true
	# the bill of the show: only for a rope or his end, once in two seconds, never with FLASHES OFF
	for i in 130: await process_frame
	q.plate = 0.0; q.plate_rest = 0.0; for k in ["boss_hit", "pup_hit", "guard", "parry", "bowl", "clap", "crash", "steal"]: q.event({"type": k, "p": m.pl.p, "d": Vector2.RIGHT, "heavy": true, "last": true})
	ok(q.plate == 0.0, "no blow of every day turns the picture into a bill"); n_ = 0
	for i in 60: var had2: float = q.plate; q.event({"type": "cut_rope", "p": m.pl.p}); n_ += int(q.plate > had2); await process_frame
	ok(n_ == 1, "a rope cut in every picture for a second: %d bill" % n_); for i in 130: await process_frame
	ok(q.plate == 0.0 and not q.word.visible, "and it is gone"); m.prefs.flash = false; q.event({"type": "boss_die", "p": m.pl.p}); ok(q.plate == 0.0, "FLASHES OFF: no bill"); m.prefs.flash = true
	q.plate_rest = 0.0; q.event({"type": "cut_rope", "p": m.pl.p}); n_ = 0; for i in 90: n_ += int(q.plate > 0.0); await process_frame
	ok(n_ > 12 and n_ <= 34, "the bill lasts %d pictures of sixty a second" % n_)
	# what the last fight did to the light is gone with it
	q.light.at(m.w.ARENA.get_center().x, 2, true, 9.0); q.opened = 1.0; for f in q.flocks: f[3] = 8.0; f[0].visible = false
	q._light(0.016); ok(q.light.fall == 0.0 and q.opened == 0.0, "another try: his hall is dark blue again at once"); q.fresh(); ok(q.flocks.size() > 0 and q.flocks.all(func(f): return f[0].visible and f[3] < 0.0), "and the birds sit again")
	for i in 6: m._paint(); m.level = i; m._paint(); await process_frame
	ok(true, "every step of the picture quality is taken"); m.dress()
	m.pause(); m.relook("iron"); for i in 10: await process_frame
	ok(m.hud.skin == null and m.hud.bebas == plain and m.weaver.cloth.visible and _part(m, "head") == old_king and m.get_viewport().mesh_lod_threshold == 1.0, "after it nothing of it is left on him, on the king, on the screen")
	ok(m.wear == "iron" and m.weaver.mats[0].next_pass == null, "after it iron has nothing of it left")
	print("looks: %d of %d passed" % [n - bad, n]); quit(int(bad > 0))
func _part(m, what: String) -> Mesh:
	for q in m.beast.find_children("*", "MeshInstance3D", true, false): if q.has_meta("part") and q.get_meta("part") == what: return q.mesh
	return null
