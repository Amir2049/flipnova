extends Control
# THE MENUS: tags of old steel that hang on threads over the living picture. What is chosen hangs on a lit thread. Mouse, fingers, keys and pad all reach everything.
var wants := ""      # what he pressed when he was asked how hard it should be
var m; var u := 1.0; var bebas: Font; var raj: Font
var screen := ""; var trail := []; var items := []; var focus := 0; var held := -1; var t := 0.0; var typed := ""; var note := ""; var note_t := 0.0; var ask := ""; var steel: Texture2D; var quiet := 0.0; var nudge := {}
const W := Color(1, 1, 1); const CY := Color(0.55, 0.93, 1.0); const AM := Color(1.0, 0.75, 0.35)
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; bebas = load("res://fonts/bebas-neue-latin-400-normal.woff2"); raj = load("res://fonts/rajdhani-latin-700-normal.woff2")
	# worn steel, made here: long scratches, stains, a few dark spots
	var f := FastNoiseLite.new(); f.seed = 5; f.frequency = 0.03; f.fractal_octaves = 4; var g := FastNoiseLite.new(); g.seed = 9; g.frequency = 0.35; var im := Image.create(256, 128, false, Image.FORMAT_RGBA8)
	for y in 128: for x in 256: var a := f.get_noise_2d(x, y * 1.6); var b := g.get_noise_2d(x * 0.05, y * 2.4); var rust := smoothstep(0.12, 0.42, a); var k := 0.72 + b * 0.22 + a * 0.18; im.set_pixel(x, y, Color(k, k, k * 1.03).lerp(Color(0.92, 0.50, 0.28) * k, rust * 0.75))
	im.generate_mipmaps(); steel = ImageTexture.create_from_image(im)
func open(s: String, keep := true) -> void:
	if screen != "" and keep: trail.append(screen)
	if not keep: trail.clear()
	screen = s; focus = 0; held = -1; t = 0; ask = ""; quiet = 0.12; _lay()
func close() -> void: screen = ""; trail.clear(); items.clear(); ask = ""
func go_back() -> void:
	if ask != "": ask = ""; return
	m.sfx.play("ui", -10, 0.8)
	if screen == "pause": m.resume(); return
	if screen in ["room", "join"]: m.leave_room()
	if trail.is_empty(): return
	var s: String = trail.pop_back(); screen = s; focus = 0; held = -1; t = 0.2; _lay()
func tell(s: String) -> void: note = s; note_t = 3.5

# ------------------------------------------------------------------ what hangs where
const HOW := ["6 KNOTS. HE TAKES HIS TIME", "4 KNOTS. AS IT IS MEANT", "3 KNOTS. TWO AT ONCE"]
const SKY := ["THE LAST ROOF", "THE FIRST ISLE", "THE SECOND ISLE", "THE THIRD ISLE", "BEFORE THE WHALE", "ON THE WHALE", "THE HIGH ISLE", "THE HEART"]      # places in the sky, sim/sky.gd checks
const SHIPS := ["THE WHALE", "THE NEEDLE", "THE SCISSORS", "THE BURNING ONE", "THE TOWER", "THE CROWN"]      # places among his ships, sim/fleet.gd checks
const CUTS := ["THE CITY", "THE FALL", "THE THIRD SIDE", "THE GIANT", "THE LAST CUT"]      # places of the duel, sim/duel.gd PLACES
const WHERE := ["THE BOXES", "THE BOXES", "THE BOXES", "THE BOXES", "THE BOXES", "THE BOXES", "THE BOXES", "BIG JAW", "THE SCENERY TRAIN", "THE SCENERY TRAIN", "UNDER THE STAGE", "THE WHEELS", "THE FURNACE", "THE GATE", "BACKSTAGE", "THE PUPPETS", "THE PAINTED SEA", "THE ROPES", "THE WINCH", "THE TRAPDOOR", "LADY POINT", "THE KING"]
func _put(id: String, label: String, r: Rect2, o := {}) -> void: var d := {"id": id, "label": label, "r": r, "sub": "", "hero": false, "kind": "tag", "size": 40.0, "rope": 22.0}; d.merge(o, true); items.append(d)
func _col(l: Array, y: float, w := 420.0, h := 74.0, gap := 18.0) -> void:
	var x := size.x / 2 - w * u / 2; var top := items.size(); for q in l: _put(q[0], q[1], Rect2(x, y, w * u, h * u), q[2] if q.size() > 2 else {}); y += (h + gap) * u
	items[top].rope = 760.0
func _lay() -> void:
	u = size.y / 720.0; items.clear(); var s := size; var cx := s.x / 2; var P = m.prefs
	match screen:
		"title":
			var y := s.y * 0.535
			if m.RACE:
				var first: bool = not P.lesson
				_put("solo" if first else "friend", "RACE" if first else "RACE A FRIEND", Rect2(cx - 250 * u, y, 500 * u, 98 * u), {"hero": true, "size": 62.0, "rope": 760.0}); y += 122 * u
				_put("friend" if first else "solo", "WITH A FRIEND" if first else "RACE A BOT", Rect2(cx - 250 * u, y, 240 * u, 70 * u), {"size": 34.0}); _put("beast", "THE BEAST", Rect2(cx + 10 * u, y, 240 * u, 70 * u), {"size": 34.0})
			elif m.heaven and m.heaven.KEY == "duel":      # one button: the newest. Under it the three chapters of before
				cx = _mid(); var on: bool = P.far_duel >= 1; _put("duel_on" if on else "duel", "GO ON" if on else "FIGHT", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 66.0 if not on else 54.0, "rope": 760.0, "sub": CUTS[P.far_duel] if on else "BEST CHAIN x%d" % P.duel_chain if P.duel_chain else ""}); y += 118 * u
				if on: _put("duel", "FROM THE START", Rect2(cx - 215 * u, y, 430 * u, 58 * u), {"size": 28.0}); y += 74 * u
				for q in [["fleet_", "HIS FLEET", -215], ["skies", "THE SKY", -70], ["road", "THE KING", 75]]: _put(q[0], q[1], Rect2(cx + q[2] * u, y, 140 * u, 66 * u), {"size": 25.0})
				if P.ease >= 0: _put("ease", "HOW HARD", Rect2(cx - 150 * u, y + 82 * u, 300 * u, 52 * u), {"size": 25.0, "sub": m.EASE[P.ease]})
			elif m.heaven and m.heaven.KEY == "fleet":      # one button: the newest. Under it the two chapters of before
				cx = _mid(); var on: bool = P.far_fleet >= 1; _put("fleet_on" if on else "fleet", "GO ON" if on else "PLAY", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 66.0 if not on else 54.0, "rope": 760.0, "sub": SHIPS[P.far_fleet] if on else "BEST CHAIN x%d" % P.fleet_chain if P.fleet_chain else ""}); y += 118 * u
				if on: _put("fleet", "FROM THE START", Rect2(cx - 215 * u, y, 430 * u, 58 * u), {"size": 28.0}); y += 74 * u
				_put("skies", "THE STOLEN SKY", Rect2(cx - 215 * u, y, 210 * u, 66 * u), {"size": 26.0}); _put("road", "THE KING", Rect2(cx + 5 * u, y, 210 * u, 66 * u), {"size": 28.0})
				if P.ease >= 0: _put("ease", "HOW HARD", Rect2(cx - 150 * u, y + 82 * u, 300 * u, 52 * u), {"size": 25.0, "sub": m.EASE[P.ease]})
			elif m.heaven:      # one button: the sky. The king waits under it
				cx = _mid(); var on: bool = P.far_sky >= 1; _put("sky_on" if on else "sky", "GO ON" if on else "PLAY", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 66.0 if not on else 54.0, "rope": 760.0, "sub": SKY[P.far_sky] if on else "%d STARS" % P.sky_lit if P.sky_lit else ""}); y += 122 * u
				if on: _put("sky", "FROM THE START", Rect2(cx - 215 * u, y, 210 * u, 66 * u), {"size": 28.0}); _put("road", "THE KING", Rect2(cx + 5 * u, y, 210 * u, 66 * u), {"size": 28.0})
				else: _put("road", "THE PUPPET KING", Rect2(cx - 190 * u, y, 380 * u, 66 * u), {"size": 32.0})
				if P.ease >= 0: _put("ease", "HOW HARD", Rect2(cx - 150 * u, y + 86 * u, 300 * u, 52 * u), {"size": 25.0, "sub": m.EASE[P.ease]})
			else:      # one button, on the left: the beast has the right side of the picture. Who has been in the hall can go straight back to it
				cx = _mid(); var on: bool = P.far >= 3; _put("on" if on else "play", "GO ON" if on else "PLAY", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 66.0 if not on else 54.0, "rope": 760.0, "sub": WHERE[P.far] if on else ""}); y += 122 * u
				if on: _put("play", "FROM THE START", Rect2(cx - 215 * u, y, 210 * u, 66 * u), {"size": 28.0}); _put("hall", "THE BEAST" if m.STAMPEDE else "THE KING", Rect2(cx + 5 * u, y, 210 * u, 66 * u), {"size": 28.0})
				else: _put("hall", "STRAIGHT TO THE BEAST" if m.STAMPEDE else "STRAIGHT TO THE KING", Rect2(cx - 190 * u, y, 380 * u, 66 * u), {"size": 32.0})
				if m.court and P.ease >= 0: _put("ease", "HOW HARD", Rect2(cx - 150 * u, y + 86 * u, 300 * u, 52 * u), {"size": 25.0, "sub": m.EASE[P.ease]})
			_put("set", "", Rect2(s.x - 100 * u - m.hud.inset.y, 26 * u, 66 * u, 66 * u), {"kind": "gear"})
		"ships":      # the chapter of 7.0
			var y := s.y * 0.34; _put("fleet_on", "GO ON", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 54.0, "rope": 760.0, "sub": SHIPS[P.far_fleet]}); _put("fleet", "FROM THE START", Rect2(cx - 190 * u, y + 122 * u, 380 * u, 66 * u), {"size": 32.0, "sub": "BEST CHAIN x%d" % P.fleet_chain if P.fleet_chain else ""}); _back()
		"skies":      # the chapter of 6.0
			var y := s.y * 0.34; _put("sky_on", "GO ON", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 54.0, "rope": 760.0, "sub": SKY[P.far_sky]}); _put("sky", "FROM THE START", Rect2(cx - 190 * u, y + 122 * u, 380 * u, 66 * u), {"size": 32.0, "sub": "%d STARS" % P.sky_lit if P.sky_lit else ""}); _back()
		"road":      # the way to the king, as before 6.0
			var y := s.y * 0.30; var on: bool = P.far >= 3; _put("on" if on else "play", "GO ON" if on else "PLAY", Rect2(cx - 215 * u, y, 430 * u, 98 * u), {"hero": true, "size": 66.0 if not on else 54.0, "rope": 760.0, "sub": WHERE[P.far] if on else ""}); y += 122 * u
			if on: _put("play", "FROM THE START", Rect2(cx - 215 * u, y, 210 * u, 66 * u), {"size": 28.0}); _put("hall", "THE BEAST" if m.STAMPEDE else "THE KING", Rect2(cx + 5 * u, y, 210 * u, 66 * u), {"size": 28.0})
			else: _put("hall", "STRAIGHT TO THE BEAST" if m.STAMPEDE else "STRAIGHT TO THE KING", Rect2(cx - 190 * u, y, 380 * u, 66 * u), {"size": 32.0})
			if not m.STAMPEDE: _put("spar", "KICK AND SPAR", Rect2(cx - 190 * u, y + 84 * u, 380 * u, 66 * u), {"size": 32.0})      # 16.0: the landing and the lane, as often as he likes: the bell there starts it again
			_back()
		"ease":      # asked once, before the first run; afterwards it hangs under PLAY
			var y := s.y * 0.27
			for i in 3: _put("ease%d" % i, m.EASE[i], Rect2(cx - 330 * u, y + i * 118 * u, 660 * u, 100 * u), {"hero": i == (P.ease if P.ease >= 0 else 1), "size": 46.0, "rope": 760.0 if i == 0 else 18.0, "sub": HOW[i]})
			_back(); if t < 0.05: focus = P.ease if P.ease >= 0 else 1
		"kings":      # which one he wants to meet: every king is open once the one before has been cut down
			var y := s.y * 0.27
			for i in 3:
				var open_: bool = i <= P.crowns; var kn := 0; for q in 3: kn += int(int(P.knots.get(str(i), 0)) & (1 << q) != 0)
				var tm: float = float(P.times.get(m.race_of("hall", i, clampi(P.ease, 0, 2)), 0.0)); _put("king%d" % i if open_ else "shut", ["THE KING", "THE KING II", "THE KING III"][i] if open_ else "?", Rect2(cx - 260 * u, y + i * 118 * u, 520 * u, 100 * u), {"hero": open_ and i == mini(2, P.crowns), "size": 46.0, "rope": 760.0 if i == 0 else 18.0, "sub": ("CUT DOWN %s FIRST" % ["", "THE KING", "KING II"][i]) if not open_ else "KNOTS %d OF 3" % kn + ("     BEST " + m.hud.clock(tm) if tm > 0 else "")})
			_back()
		"levels":
			var l := []; for k in ["easy", "normal", "hard"]: l.append(["lv_" + k, k.to_upper(), {"sub": "WON %d" % P.wins.get(k, 0), "hero": k == P.level}])
			_col(l, s.y * 0.36); _back(); for i in 3: if items[i].hero and t < 0.05: focus = i
		"friend": _col([["open", "OPEN A ROOM", {"hero": true}], ["code", "I HAVE A CODE"]], s.y * 0.40, 460, 86); _back()
		"room": _put("copy", "COPY LINK" if m.link() != "" else "COPY CODE", Rect2(cx - 150 * u, s.y * 0.70, 300 * u, 64 * u), {"size": 32.0}); _back()
		"join":
			if m.room == null:
				var abc: String = m.Room.ABC; var w := 82.0 * u; var x0 := cx - w * 4; var y := s.y * 0.40
				for i in abc.length(): _put("k_" + abc[i], abc[i], Rect2(x0 + (i % 8) * w, y + (i / 8) * w, w - 9 * u, w - 9 * u), {"kind": "key"})
				_put("del", "DELETE", Rect2(cx - 110 * u, y + 3 * w + 10 * u, 220 * u, 60 * u), {"size": 30.0})
			_back()
		"settings":
			var y := s.y * 0.215; var l := [["sound", "SOUND"], ["air", "THE PLACE"], ["shake", "SCREEN SHAKE"]]
			for q in l: _put(q[0], q[1], Rect2(cx - 330 * u, y, 660 * u, 62 * u), {"kind": "slide"}); y += 74 * u
			_put("flash", "FLASHES  " + ("ON" if P.flash else "OFF"), Rect2(cx - 330 * u, y, 660 * u if not OS.has_feature("pc") and not OS.has_feature("web") else 321 * u, 62 * u), {"size": 34.0})
			if OS.has_feature("pc") or OS.has_feature("web"): _put("full", "FULL SCREEN  " + ("ON" if P.full else "OFF"), Rect2(cx + 9 * u, y, 321 * u, 62 * u), {"size": 34.0})
			y += 74 * u; _put("look", "PICTURE  " + m.LOOKS[P.look], Rect2(cx - 330 * u, y, 321 * u, 62 * u), {"size": 34.0}); _put("tap", "THREAD  " + ("TAP" if P.tap else "HOLD"), Rect2(cx + 9 * u, y, 321 * u, 62 * u), {"size": 34.0}); y += 80 * u
			if not m.hud.touch: _put("keys", "KEYS", Rect2(cx - 330 * u, y, 321 * u, 62 * u), {"size": 34.0}); _put("learn", "LEARN AGAIN", Rect2(cx + 9 * u, y, 321 * u, 62 * u), {"size": 34.0})
			else: _put("buzz", "VIBRATION  " + ("ON" if P.buzz else "OFF"), Rect2(cx - 330 * u, y, 321 * u, 62 * u), {"size": 34.0}); _put("learn", "LEARN AGAIN", Rect2(cx + 9 * u, y, 321 * u, 62 * u), {"size": 34.0})
			y += 74 * u; _put("feel", "HITS, ZOOM, BUTTONS", Rect2(cx - 330 * u, y, 660 * u, 62 * u), {"size": 32.0, "hero": true}); _back()
		"feel":      # what can be too much for an eye or a thumb, each by itself
			var l := [["holds", "SHORT STOP ON A HIT  " + _on(P.holds)], ["zooms", "ZOOM AND SLOW MOTION  " + _on(P.zooms)], ["streaks", "STREAKS BEHIND HIM  " + _on(P.streaks)]]; if m.hud.touch: l += [["drag", "AIM THE THREAD BY DRAGGING  " + _on(P.drag)], ["arrange", "MOVE THE BUTTONS"]]
			for i in l.size(): _put(l[i][0], l[i][1], Rect2(cx - 330 * u, s.y * 0.24 + i * 82 * u, 660 * u, 68 * u), {"size": 34.0})
			_back()
		"arrange": _put("spots", "AS BEFORE", Rect2(cx - 300 * u, s.y * 0.20, 250 * u, 66 * u), {"size": 32.0}); _back()
		"keys":
			_col([["b_jump", "JUMP"], ["b_thread", "THREAD"], ["b_dash", "DASH"], ["b_hit", "HIT"], ["b_reset", "AS BEFORE", {"size": 30.0}], ["stick", "PAD STICK  " + P.STICKS[P.stick], {"size": 30.0}]], s.y * 0.24, 520, 66, 12)
			for k in 4: items[k].sub = "PRESS A KEY" if ask == items[k].id else P.name_of(items[k].id.trim_prefix("b_"))
			_back()
		"pause":
			var l := [["resume", "GO ON", {"hero": true}]]; if not m.online(): l.append(["again", "START AGAIN"])
			var pair: bool = m.kind == "beast"; if not pair: l.append(["set", "SETTINGS"])
			var y1: float = s.y * (0.21 if m.court else 0.25); _col(l, y1); var y := y1 + l.size() * 92 * u
			if pair:
				for q in [["moves", "MOVES", 0, 0], ["report", "THIS FIGHT", 1, 0], ["numb", "PRACTICE  " + ("ON" if m.pl.numb else "OFF"), 0, 1], ["set", "SETTINGS", 1, 1]]: _put(q[0], q[1], Rect2(cx + (-250 + 255 * q[2]) * u, y + q[3] * 84 * u, 245 * u, 68 * u), {"size": 30.0, "rope": 14.0})
				y += 168 * u
				if m.court: _put("ease", m.EASE[clampi(P.ease, 0, 2)], Rect2(cx - 250 * u, y, 245 * u, 58 * u), {"size": 28.0, "rope": 14.0}); _put("spar", "KICK AND SPAR", Rect2(cx + 5 * u, y, 245 * u, 58 * u), {"size": 26.0, "rope": 14.0}); y += 74 * u
			_put("leave", "LEAVE" if ask != "leave" else "SURE? LEAVE", Rect2(cx - 210 * u, y, 420 * u, 70 * u), {"hero": ask == "leave", "size": 36.0})
		"result":
			var l := []; var y := s.y * 0.74
			if m.match_over(): _put("next", "RACE AGAIN" if not m.asked else "WAITING", Rect2(cx - 270 * u, y, 330 * u, 80 * u), {"hero": not m.asked, "size": 44.0}); _put("leave", "LEAVE", Rect2(cx + 80 * u, y, 190 * u, 80 * u), {"size": 36.0})
			else: _put("next", "NEXT RACE", Rect2(cx - 190 * u, y, 380 * u, 76 * u), {"hero": true, "size": 44.0})
			if m.online() and not m.match_over(): items.clear()      # it starts by itself for both
		"skywin": _put(m.kind if m.heaven else "sky", "AGAIN", Rect2(cx - 375 * u, s.y * 0.855, 240 * u, 76 * u), {"hero": true}); _put("road", "NOW HIM" if m.heaven and m.heaven.KEY in ["fleet", "duel"] else "THE KING", Rect2(cx - 120 * u, s.y * 0.855, 240 * u, 76 * u), {"size": 34.0}); _put("leave", "LEAVE", Rect2(cx + 135 * u, s.y * 0.855, 240 * u, 76 * u))
		"beastwin" when m.court and m.boss.grade < 2 and not m.eased:
			var y := s.y * 0.855; var x := cx - 470 * u; for q in [["harder", ["KING II", "KING III"][m.boss.grade], 270, true], ["beast", "AGAIN", 200, false], ["report", "THIS FIGHT", 230, false], ["leave", "LEAVE", 200, false]]: _put(q[0], q[1], Rect2(x, y, q[2] * u, 76 * u), {"hero": q[3], "size": 40.0 if q[3] else 32.0}); x += (q[2] + 13) * u
		"beastwin": _put("beast", "AGAIN", Rect2(cx - 375 * u, s.y * 0.855, 240 * u, 76 * u), {"hero": true}); _put("report", "THIS FIGHT", Rect2(cx - 120 * u, s.y * 0.855, 240 * u, 76 * u), {"size": 34.0}); _put("leave", "LEAVE", Rect2(cx + 135 * u, s.y * 0.855, 240 * u, 76 * u))
		"moves":
			_back(); if m.court: _put("page", ["IN THE AIR", "THE ROPE IS THE WEAPON", "WITH THE LIVING THREAD", "THE FIRST PAGE"][page], Rect2(s.x - 350 * u - m.hud.inset.x, 30 * u, 320 * u, 58 * u), {"size": 26.0})
		"report": _back()
		"gone": _put("leave", "OK", Rect2(cx - 130 * u, s.y * 0.60, 260 * u, 76 * u), {"hero": true})
	focus = clampi(focus, 0, maxi(0, items.size() - 1))
func _on(q: bool) -> String: return "ON" if q else "OFF"
func _back() -> void: _put("back", "", Rect2(30 * u + m.hud.inset.x, 26 * u, 76 * u, 66 * u), {"kind": "back"})

# ------------------------------------------------------------------ hands
func _at(p: Vector2) -> int:
	for i in items.size(): if items[i].r.grow(5 * u).has_point(p): return i
	return -1
func input(e: InputEvent) -> void:
	if e is InputEventScreenTouch: m.hud.touch = true; _point(e.position, e.pressed); return
	if e is InputEventScreenDrag: _slide(e.position); return
	if e is InputEventMouseMotion: var i := _at(e.position); if i >= 0 and i != focus and held < 0: focus = i; m.sfx.play("ui", -20, 1.3); _slide(e.position); return
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT: _point(e.position, e.pressed); return
	if e is InputEventKey and e.pressed:
		var k: int = e.physical_keycode
		if ask.begins_with("b_") and not e.echo:
			if k != KEY_ESCAPE: m.prefs.bind(ask.trim_prefix("b_"), k); m.sfx.play("catch", -8)
			ask = ""; return
		if screen == "join" and m.room == null and not e.echo:
			var ch := char(e.unicode).to_upper() if e.unicode > 0 else ""; if ch == "" or ch not in m.Room.ABC: ch = OS.get_keycode_string(k) if OS.get_keycode_string(k).length() == 1 else ""
			if k == KEY_BACKSPACE: act("del"); return
			if ch != "" and ch in m.Room.ABC: act("k_" + ch); return
		match k:
			KEY_ESCAPE: if not e.echo: go_back()
			KEY_UP, KEY_W: _move(Vector2.UP)
			KEY_DOWN, KEY_S: _move(Vector2.DOWN)
			KEY_LEFT, KEY_A: _move(Vector2.LEFT)
			KEY_RIGHT, KEY_D: _move(Vector2.RIGHT)
			KEY_ENTER, KEY_KP_ENTER, KEY_SPACE: if not e.echo and quiet <= 0 and items.size(): act(items[focus].id)
	if e is InputEventJoypadButton and e.pressed:
		m.pad = true
		match e.button_index:
			JOY_BUTTON_DPAD_UP: _move(Vector2.UP)
			JOY_BUTTON_DPAD_DOWN: _move(Vector2.DOWN)
			JOY_BUTTON_DPAD_LEFT: _move(Vector2.LEFT)
			JOY_BUTTON_DPAD_RIGHT: _move(Vector2.RIGHT)
			JOY_BUTTON_A, JOY_BUTTON_START: if quiet <= 0 and items.size(): act(items[focus].id)
			JOY_BUTTON_B: go_back()
	if e is InputEventJoypadMotion and e.axis in [JOY_AXIS_LEFT_X, JOY_AXIS_LEFT_Y]:
		var was: bool = nudge.get(e.axis, false); nudge[e.axis] = absf(e.axis_value) > 0.6; if nudge[e.axis] and not was: _move(Vector2(signf(e.axis_value), 0) if e.axis == JOY_AXIS_LEFT_X else Vector2(0, signf(e.axis_value)))
func _point(p: Vector2, on: bool) -> void:
	if quiet > 0: return
	var i := _at(p); if screen == "arrange" and not on: moving = ""
	if on:
		if screen == "arrange" and i < 0: for k in m.hud.btn: if p.distance_to(m.hud.btn[k].c) < m.hud.btn[k].r: moving = k; grab_at = p - m.hud.btn[k].c
		held = i; if i >= 0: focus = i
		_slide(p); return
	var was := held; held = -1; if i >= 0 and i == was and items[i].kind != "slide": act(items[i].id)
## he moves a button: it follows his finger, and where it would lie on another one it stays where it was
var moving := ""; var grab_at := Vector2.ZERO
func _carry(p: Vector2) -> void:
	var H = m.hud; var c: Vector2 = H.held_in(p - grab_at, H.btn[moving].r); for k in H.btn: if k != moving and c.distance_to(H.btn[k].c) < H.btn[k].r + H.btn[moving].r + 6 * u: return
	var was: Vector2 = m.prefs.spots.get(moving, Vector2.ZERO); m.prefs.spots[moving] = was + (c - H.btn[moving].c) / u; m.prefs.write(); H.layout()
func _slide(p: Vector2) -> void:
	if screen == "arrange" and moving != "": _carry(p); return
	if held < 0 or held >= items.size() or items[held].kind != "slide": return
	var r: Rect2 = items[held].r; _choose(items[held].id, clampi(int(round((p.x - r.position.x - 300 * u) / (320 * u) * 10)), 0, 10))
func _choose(k: String, v: int) -> void:
	if m.prefs.get(k) == v: return
	m.prefs.set(k, v); m.settle(); m.prefs.write(); m.sfx.play("catch" if k != "shake" else "land", -8); if k == "shake": m.shake(0.7)
func _move(d: Vector2) -> void:
	if items.is_empty(): return
	if items[focus].kind == "slide" and d.x != 0: _choose(items[focus].id, clampi(m.prefs.get(items[focus].id) + int(d.x), 0, 10)); return
	var c: Vector2 = items[focus].r.get_center(); var best := -1; var bd := INF
	for i in items.size():
		if i == focus: continue
		var q: Vector2 = items[i].r.get_center() - c; var al := q.dot(d); if al < 4 * u: continue
		var k := al + absf(q.dot(Vector2(-d.y, d.x))) * 1.8; if k < bd: bd = k; best = i
	if best >= 0: focus = best; m.sfx.play("ui", -18, 1.2)
func act(id: String) -> void:
	m.sfx.start(); m.sfx.play("ui", -8); var P = m.prefs
	if id != "leave" and ask == "leave": ask = ""
	if (m.court or m.heaven) and P.ease < 0 and id in ["play", "on", "hall", "learn", "sky", "sky_on", "skies", "fleet", "fleet_", "fleet_on", "duel", "duel_on"]: wants = id; open("ease"); return      # once, before the first run
	match id:
		"back": go_back()
		"set": open("settings")
		"solo":
			if P.lesson: open("levels")
			else: m.solo("easy", true)
		"friend": open("friend")
		"beast": m.beast_now(m.from)
		"play": m.beast_now(0)
		"spar": m.beast_now(m.SPAR)
		"duel": m.sky_now(0, "duel")
		"duel_on": m.sky_now(P.far_duel, "duel")
		"fleet_":
			if P.far_fleet >= 1: open("ships")
			else: m.sky_now(0, "fleet")
		"fleet": m.sky_now(0, "fleet")
		"fleet_on": m.sky_now(P.far_fleet, "fleet")
		"skies":
			if P.far_sky >= 1: open("skies")
			else: m.sky_now(0, "sky")
		"sky": m.sky_now(0, "sky")
		"sky_on": m.sky_now(P.far_sky, "sky")
		"road": open("road")
		"on": m.beast_now(P.far)
		"hall":
			if not m.STAMPEDE and P.crowns > 0: open("kings")
			else: m.beast_now(m.HALL)
		"ease":
			if screen == "pause": m.ease_to((clampi(P.ease, 0, 2) + 1) % 3); tell(HOW[P.ease])
			else: wants = ""; open("ease")
		"ease0", "ease1", "ease2":
			m.ease_to(int(id.right(1))); var go: String = wants; wants = ""
			if go == "": go_back()
			else:
				if not trail.is_empty(): screen = trail.pop_back()      # BACK never leads to the question again
				act(go)
		"king0", "king1", "king2": P.grade = int(id.right(1)); P.write(); m.beast_now(m.HALL)
		"harder": P.grade = mini(2, m.boss.grade + 1); P.write(); m.beast_now(m.from)
		"shut": m.sfx.play("clank", -10)
		"look": P.look = (P.look + 1) % 5; P.write(); m.dress()
		"open": m.open_room("")
		"code": typed = ""; open("join")
		"copy": DisplayServer.clipboard_set(m.link() if m.link() != "" else m.room.code); tell("COPIED")
		"del": typed = typed.left(-1)
		"buzz": P.buzz = not P.buzz; P.write(); if P.buzz: Input.vibrate_handheld(40)
		"flash": P.flash = not P.flash; P.write()
		"feel": open("feel")
		"arrange": m.hud.layout(); open("arrange")
		"spots": P.spots = {}; P.write(); m.hud.layout()
		"holds", "zooms", "streaks", "drag": P.set(id, not P.get(id)); P.write(); m._let_all_go()
		"tap": P.tap = not P.tap; P.write(); m._let_all_go()
		"stick": P.stick = (P.stick + 1) % 3; P.write()
		"full": P.full = not P.full; m.settle(); P.write()
		"learn":
			P.known = {}; P.lesson = false; P.write()
			if m.RACE: m.solo("easy", true)
			else: m.beast_now(0)
		"keys": open("keys")
		"moves": page = 0; open("moves")
		"page": page = (page + 1) % 4; open("moves")
		"report": open("report")
		"numb": m.practice(not m.pl.numb); tell("YOU CAN BE HIT, NOT BEATEN. NO BEST TIME" if m.pl.numb else "EVERY HIT COUNTS AGAIN")
		"b_reset": P.keys = P.KEYS.duplicate(); P.write()
		"resume": m.resume()
		"again": m.restart()
		"next": m.next()
		"leave":
			if screen == "pause" and ask != "leave": ask = "leave"
			else: m.leave()
	if id.begins_with("b_") and id != "b_reset": ask = id
	if id.begins_with("lv_"): P.level = id.trim_prefix("lv_"); P.write(); m.solo(P.level, false)
	if id.begins_with("k_") and typed.length() < 4: typed += id.trim_prefix("k_"); if typed.length() == 4: m.join_room(typed)

# ------------------------------------------------------------------ drawing
func text(f: Font, at: Vector2, s: String, sz: float, c: Color, center := true) -> void:
	var w := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, int(sz)).x; var p := at - Vector2(w / 2 if center else 0.0, 0); draw_string_outline(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, int(sz), int(sz * 0.20), Color(0.01, 0.02, 0.03, 0.7 * c.a)); draw_string(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, int(sz), c)
func fit(f: Font, s: String, sz: float, w: float) -> float: var l := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, int(sz)).x; return sz if l <= w else sz * w / l
func _process(dt: float) -> void:
	if screen == "": if visible: visible = false; return
	visible = true; t += dt; quiet = maxf(0, quiet - dt); note_t = maxf(0, note_t - dt); _lay(); queue_redraw()
## in PAINT+ the boards are of wood and gold (view/hud_plus.gd), otherwise of steel
var skin = null; var plain := []
func dress(q) -> void:
	if plain.is_empty(): plain = [bebas, raj]
	skin = q; bebas = q.big if q else plain[0]; raj = q.small if q else plain[1]
func _steel(r: Rect2, o: Dictionary, on: bool, a: float, h: Vector2, pts: PackedVector2Array, sh: PackedVector2Array) -> void:
	draw_colored_polygon(sh, Color(0, 0, 0, 0.45 * a))
	var hi := Color(1.0, 0.56, 0.24) if o.hero else Color(0.42, 0.50, 0.56); var lo := Color(0.62, 0.20, 0.08) if o.hero else Color(0.17, 0.21, 0.25); if on: hi = hi.lightened(0.16); lo = lo.lightened(0.08)
	var cs := PackedColorArray(); var uv := PackedVector2Array(); for p in pts: var q := (p.y + h.y) / (2 * h.y); var cc := hi.lerp(lo, q); cc.a = a; cs.append(cc); uv.append(Vector2(p.x + r.position.x * 0.37, p.y + r.position.y * 0.61) / (330 * u) + Vector2(0.5, 0.5))
	texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED; draw_polygon(pts, cs, uv, steel)
	draw_polyline(PackedVector2Array([pts[7], pts[0], pts[1], pts[2]]), Color(1, 0.95, 0.88, 0.55 * a), 2 * u, true); draw_polyline(PackedVector2Array([pts[3], pts[4], pts[5], pts[6]]), Color(0, 0, 0, 0.6 * a), 2 * u, true)
	if on: draw_polyline(pts + PackedVector2Array([pts[0]]), Color(CY.r, CY.g, CY.b, 0.9 * a), 2.5 * u, true)
	if o.kind != "key" and h.x > 60 * u: for q in [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)]: var p: Vector2 = q * (h - Vector2(17, 15) * u); draw_circle(p + Vector2(0, 1.5) * u, 5 * u, Color(0, 0, 0, 0.55 * a)); draw_circle(p, 4.2 * u, Color(0.80, 0.80, 0.78, a)); draw_circle(p - Vector2(1.2, 1.4) * u, 1.6 * u, Color(1, 1, 1, a))
func tag(r: Rect2, o: Dictionary, on: bool, down: bool, delay: float) -> void:
	var a := clampf((t - delay) * 6.0, 0, 1); var e := 1.0 - pow(1.0 - a, 3.0); if a <= 0: return
	var drop := (1.0 - e) * -60 * u + (3 * u if down else 0.0) - (3 * u if on and not down else 0.0); var c := r.get_center() + Vector2(0, drop); var hang: float = 0.0 if o.kind in ["key", "slide"] else 1.0; var sw: float = sin(t * 1.3 + r.position.x * 0.01 + r.position.y * 0.02) * 0.006 * hang
	draw_set_transform(c, sw, Vector2.ONE * (0.97 if down else 1.0)); var h := r.size / 2; var k := minf(14 * u, h.y * 0.35)
	if hang > 0: for sx in [-1.0, 1.0]: var x: float = sx * (h.x - 26 * u) if h.x > 60 * u else sx * h.x * 0.5; var th := CY if on else AM * Color(1, 1, 1, 0.35); if on: draw_line(Vector2(x, -h.y), Vector2(x, -h.y - o.rope * u), Color(CY.r, CY.g, CY.b, 0.18 * a), 8 * u); draw_line(Vector2(x, -h.y + 8 * u), Vector2(x, -h.y - o.rope * u), Color(th.r, th.g, th.b, th.a * a), (2.4 if on else 1.4) * u, true)
	var pts := PackedVector2Array([Vector2(-h.x + k, -h.y), Vector2(h.x - k, -h.y), Vector2(h.x, -h.y + k), Vector2(h.x, h.y - k), Vector2(h.x - k, h.y), Vector2(-h.x + k, h.y), Vector2(-h.x, h.y - k), Vector2(-h.x, -h.y + k)])
	var sh := PackedVector2Array(); for p in pts: sh.append(p + Vector2(0, 6 * u)); 
	if skin: skin.plate(self, h, u, a, o.hero, on)
	else: _steel(r, o, on, a, h, pts, sh)
	var ink := Color(1, 0.97, 0.92, a)
	match o.kind:
		"gear":
			for i in 8: var d := Vector2.from_angle(i * TAU / 8 + t * (0.6 if on else 0.1)); draw_line(d * 13 * u, d * 21 * u, ink, 7 * u)
			draw_arc(Vector2.ZERO, 12 * u, 0, TAU, 24, ink, 6 * u, true)
		"back": draw_polyline(PackedVector2Array([Vector2(8, -15) * u, Vector2(-9, 0) * u, Vector2(8, 15) * u]), ink, 6 * u, true)
		"slide":
			text(bebas, Vector2(-h.x + 40 * u, 12 * u), o.label, 34 * u, ink, false); var v: int = m.prefs.get(o.id)
			for i in 10: var p := Rect2(-h.x + 300 * u + i * 32 * u, -15 * u, 24 * u, 30 * u); draw_rect(p, Color(0.02, 0.03, 0.04, 0.75 * a)); if i < v: draw_rect(p.grow(-3 * u), Color(CY.r, CY.g, CY.b, a) if on else Color(AM.r, AM.g, AM.b, a))
		_:
			var sz: float = o.size * u; if o.sub != "":
				text(bebas, Vector2(-h.x + 40 * u, sz * 0.35), o.label, sz, ink, false); var q: float = 25 * u; var w := raj.get_string_size(o.sub, HORIZONTAL_ALIGNMENT_LEFT, -1, int(q)).x; text(raj, Vector2(h.x - 40 * u - w, q * 0.34), o.sub, q, Color(1, 0.93, 0.8, a), false)
			else: sz = fit(bebas, o.label, sz, h.x * 2 - 50 * u) if o.kind != "key" else sz; text(bebas, Vector2(0, sz * 0.36), o.label, sz, ink)
	draw_set_transform(Vector2.ZERO)
func head(s: String, y := 0.17, c := W) -> void: text(bebas, Vector2(size.x / 2, size.y * y), s, 66 * u, Color(c.r, c.g, c.b, clampf(t * 5, 0, 1)))
func _mid() -> float: return maxf(size.x * 0.27, 390 * size.y / 720.0)
func thread_under(y: float, w: float, cx := size.x / 2) -> void:
	var pts := PackedVector2Array(); for i in 41: var k := i / 40.0; pts.append(Vector2(cx - w / 2 + w * k, y + sin(k * PI) * 16 * u + sin(k * 26 + t * 4) * 1.6 * u))
	draw_polyline(pts, Color(0.4, 0.9, 1.0, 0.25), 9 * u, true); draw_polyline(pts, Color(0.75, 0.97, 1.0), 3 * u, true)
func _draw() -> void:
	if screen == "" or size.y < 60 or m.frames < 6: return
	var s := size; var dim := {"title": 0.26 if m.RACE else 0.0, "result": 0.0, "beastwin": 0.0, "skywin": 0.0}.get(screen, 0.60) as float; if dim > 0: draw_rect(Rect2(Vector2.ZERO, s), Color(0.045, 0.026, 0.085, dim * clampf(t * 6, 0, 1)))
	if screen == "title" and not m.RACE: var k := clampf(t * 3, 0, 1); var c0 := Color(0.035, 0.018, 0.070, 0.80 * k); var c1 := Color(0.035, 0.018, 0.070, 0.0); var xe := s.x * 0.62; draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(xe, 0), Vector2(xe, s.y), Vector2(0, s.y)]), PackedColorArray([c0, c1, c1, c0]))
	_tags()      # what is written hangs in front of the threads
	match screen:
		"title":
			var y := s.y * 0.33; var cx := s.x / 2 if m.RACE else _mid(); var big := 158 * u; var wide: float = bebas.get_string_size("THREADBREAK", HORIZONTAL_ALIGNMENT_LEFT, -1, int(big)).x; var room: float = 2.0 * (minf(cx, s.x - cx) - 30 * u - m.hud.inset.x)
			if wide > room: big *= room / wide; wide = room      # the carved letters are wider than the iron ones: all of the name in the picture
			text(bebas, Vector2(cx, y), "THREADBREAK", big, W); thread_under(y + 26 * u, wide, cx)
			text(raj, Vector2(cx, y + 92 * u), "FIRST ONE THERE BREAKS THE THREAD" if m.RACE else "HE CUTS. YOU BIND." if m.heaven and m.heaven.KEY == "duel" else "HE SENT HIS FLEET. BURN IT DOWN." if m.heaven and m.heaven.KEY == "fleet" else "THE KING STOLE THE STARS. TAKE THEM BACK." if m.heaven else "SWING IN. BRING IT DOWN." if m.STAMPEDE else "THREE ROPES HOLD HIM. CUT THEM.", 27 * u, AM)
		"road": head("THE PUPPET KING", 0.16)
		"skies": head("THE STOLEN SKY", 0.16)
		"ships": head("BURN HIS FLEET", 0.16)
		"ease": head("HOW HARD?", 0.16)
		"levels": head("WHO DO YOU RACE?")
		"kings": head("WHICH KING?", 0.16)
		"friend": head("TWO PLAYERS, ONE THREAD")
		"settings": head("SETTINGS", 0.15); text(raj, Vector2(s.x / 2, s.y * 0.985), "CROWD SOUNDS: GREGOR QUENDEL, CC BY 4.0", 17 * u, Color(0.80, 0.85, 0.88, 0.8))
		"feel": head("HITS, ZOOM, BUTTONS", 0.15)
		"arrange": head("PULL THEM WHERE YOU LIKE", 0.13); for k in m.hud.btn: var b = m.hud.btn[k]; draw_circle(b.c, b.r, Color(0.02, 0.05, 0.08, 0.7)); draw_arc(b.c, b.r, 0, TAU, 40, CY if moving == k else Color(1, 1, 1, 0.8), 4 * u, true); m.hud._icon_on(self, k, b.c, b.r * 0.5, W, u)
		"keys": head("KEYS", 0.15)
		"moves": _moves(s)
		"report": _report(s)
		"pause": head("PAUSED" if not m.online() else "THE RACE GOES ON")
		"room":
			var c: String = m.room.code if m.room else ""
			for i in c.length(): var r := Rect2(s.x / 2 + (i - 2) * 128 * u + 6 * u, s.y * 0.29, 116 * u, 140 * u); tag(r, {"kind": "tag", "label": c[i], "sub": "", "hero": true, "size": 110.0, "rope": 760.0}, false, false, i * 0.05)
			head("YOUR ROOM"); var st: String = m.room.state if m.room else ""; text(raj, Vector2(s.x / 2, s.y * 0.60), "TELL YOUR FRIEND THIS CODE" if st == "waiting" else "CALLING THE SERVER" + ".".repeat(int(t * 3) % 4), 30 * u, CY); if st == "waiting": text(raj, Vector2(s.x / 2, s.y * 0.65), "waiting" + ".".repeat(int(t * 2) % 4), 24 * u, Color(1, 1, 1, 0.7))
		"join":
			head("YOUR FRIEND'S CODE", 0.13)
			for i in 4: var r := Rect2(s.x / 2 + (i - 2) * 92 * u + 5 * u, s.y * 0.19, 82 * u, 96 * u); draw_rect(r, Color(0.02, 0.03, 0.05, 0.8)); draw_rect(r, CY if i == typed.length() else Color(1, 1, 1, 0.3), false, 3 * u); if i < typed.length(): text(bebas, r.get_center() + Vector2(0, 28 * u), typed[i], 80 * u, W)
			if m.room: text(raj, Vector2(s.x / 2, s.y * 0.52), "LOOKING FOR THE ROOM" + ".".repeat(int(t * 3) % 4), 32 * u, CY)
		"gone": head(m.gone_why, 0.45)
	if note_t > 0: text(raj, Vector2(s.x / 2, s.y * 0.95), note, 30 * u, Color(1, 0.85, 0.5, minf(1, note_t * 2)))
	if m.prefs.broken and screen == "settings": text(raj, Vector2(s.x / 2, s.y * 0.95), "THIS DEVICE DOES NOT LET ME REMEMBER SETTINGS", 24 * u, AM)
## every blow, how it is done with what he holds in his hands, and what it is good for. The ones he has landed in this fight are lit
const LIST := [["lash", "HIT, HIT, HIT", "three in a row while they land"], ["heavy", "HOLD HIT, LET GO", "cuts plates, stops the bolts. A miss costs"], ["rise", "UP + HIT", "off the floor and into the air"], ["air", "HIT IN THE AIR", "keeps you up for a moment"], ["bounce", "DOWN + HIT", "from above: bounce, lower each time"], ["orbit", "HIT ON THE THREAD", "all round you while you swing"],
	["grapple", "THREAD ON THE HORN, HIT", "pulls you in, feet first"], ["sling", "THREAD, DASH, HIT", "the longer the pull, the harder"], ["guard", "HIT AS THE RING CLOSES", "horns, tail and charge. It reels"], ["slip", "DASH AT THE LAST MOMENT", "through anything but fire"], ["counter", "HIT AFTER EITHER", "strong, and very quick"], ["trap", "DOWN + THREAD ON THE FLOOR", "it runs into it and trips"], ["tie", "DOWN + JUMP ON A THREAD", "it stays tied: THREAD on the other end"], ["steal", "THREAD ON THE HORN AS IT RUNS", "its charge is yours"], ["parts", "HIT A PART UNTIL IT HANGS LOOSE", "then hard, or tie it: it comes off"], ["break", "FIVE KNOTS, THEN HOLD HIT", "UNBOUND: right through the beast"]]
const FORKING := {"grapple": ["grapple", "THREAD ON HIS HAND, HIT", ""], "steal": ["steal", "THREAD ON HIM AS HE RUSHES", ""], "parts": ["lift_", "STAND ON HIS HAND AS IT RISES", "it throws you: up to the rings"], "guard": ["guard", "HIT AS THE RING CLOSES", ""]}
const KINGS := {"heavy": "through a rope faster. A miss costs", "bounce": "from above: his crown, his hand", "grapple": "pulls you in, feet first", "guard": "sweep and swing: the hand falls flat", "trap": "his sweeping hand trips over it", "tie": "tie his hand to the floor: it stays", "steal": "THREAD on his hand as it sweeps", "lift_": "it throws you up, to the rings and his crown", "break": "UNBOUND: right through the rope"}
## the second page (4.0): what he does with one of them, and the blows that came with it
const WEAVE := [["flail", "HOLD THREAD NEAR A PUPPET", "whirl it: it hits everybody round you"], ["hurl", "LET THE THREAD GO", "it flies where you point: at another, at the king"], ["slam", "HIT WHILE YOU WHIRL", "over your shoulder onto the rest"], ["clash", "HIT WITH ANOTHER IN FRONT", "their heads together"], ["driver", "KNEE IT UP, JUMP, HIT", "down with it, its head first"], ["knee", "DASH WHILE YOU WHIRL", "it comes to your knee and goes up"], ["mate", "JUMP WHILE YOU WHIRL A WEAK ONE", "its string is yours: it hits when you hit"], ["draw", "DASH THROUGH THEM, HIT", "sews them up, then pulls them together"], ["drive", "RUN AT IT, HIT", "a flying kick, it flies too"], ["hammer", "FOUR HITS", "the last one throws them all up"],
	["trip", "DOWN + HIT", "takes the legs away, also under a shield"], ["heel", "HIT, HIT IN THE AIR", "keeps it up there with you"], ["axe", "A THIRD HIT IN THE AIR", "drives it into the floor"], ["yoyo", "HOLD HIT, LET GO", "the reel goes out and comes back: two hits"], ["world", "UP + HOLD HIT", "round the world: both sides at once"], ["meteor", "DOWN + HOLD HIT IN THE AIR", "down like a stone, all around feel it"], ["break", "FIVE KNOTS, THEN HOLD HIT", "UNBOUND: right through the rope"]]
## 14.0: what hangs on the rope. The blade makes them limp, the thread ends them
const ROPE := [["limp", "HIT THEM UNTIL THEY HANG LIMP", "a cyan ring runs out round them"], ["taken_", "THREAD ON A LIMP ONE", "that is what ends him: throw him, hang him"], ["ball", "HIT ON THE SWING, ONE AHEAD", "he comes along between your legs"], ["ballfly", "HIT AGAIN, OR LET GO", "he flies with all your speed"], ["bungee", "DOWN + HIT ON A RING", "straight down and back up, all round it fly"], ["hook", "HIT IN THE AIR, ONE FAR OFF", "the thread pulls you in, feet first"],
	["strung", "UP + LET GO UNDER A RING", "he hangs there: hit him, he hits the rest"], ["torn", "THREAD ON A SHIELD", "it is yours: whirl it, throw it"], ["acro", "THE ONE UP ON HIS BAR", "jump and kick, or hit his club back"], ["fray", "THE KING'S LAST STRAND", "no blade: a swing, a throw, a fall"]]
const ROPE_NAME := {"limp": "LIMP", "taken_": "GRAB HIM", "ballfly": "LET HIM FLY", "acro": "THE ACROBAT", "fray": "LAST STRAND", "lift_": "THE LIFT", "chase": "AFTER HIM", "recall": "PULLED BACK", "k_ball": "HIS BALL", "k_fire": "POWDER KEGS", "k_fan": "WIND MACHINE", "k_gun": "GREAT CANNON", "k_ship": "THE SHIP", "k_wind": "THE STORM"}
## 15.0 and 16.0: out of the swing, up with one of them, and what stands about in his theatre
const AIR := [["flykick", "LET GO OF A SWING, HIT", "foot first into him. Then THREAD: the next ring"], ["snip", "THE SAME, STICK UP", "through the king's rope instead"], ["upper", "UP + HIT, ONE BEFORE YOU", "he goes up. Stick to a side: into the one there"], ["chase", "THEN JUMP", "up after him"], ["recall", "THEN THREAD, SHORT", "back to you"], ["through", "DASH, UP THERE", "through him. Then HIT: the thread draws tight"], ["bounce", "DOWN + HIT, UP THERE", "over him and off his back"], ["dive", "DOWN AND A SIDE + HIT", "down on the slant with him"], ["meteor", "DOWN + HOLD HIT, LET GO", "down with all your weight. A miss costs"], ["toss", "HIT AS HIS BLADE COMES, HIT", "thrown where the stick points"],
	["k_ball", "HIT THE BALL", "it bowls them over. Jump on it: ride"], ["k_fire", "HIT A KEG", "it flies and goes off where it lands"], ["k_fan", "HIT ITS WHEEL", "one gust: off the edge with them"], ["k_gun", "JUMP IN, THEN HIT", "you are the ball"], ["k_ship", "JUMP ON, HIT ITS GUN", "it sails with you"], ["k_wind", "HOLD JUMP IN THE WIND", "your scarf carries you up"]]
var page := 0
func _row(r: Rect2, lit: bool) -> void:
	if skin: skin.strip(self, r, u, lit); return
	draw_rect(r, Color(0.03, 0.05, 0.07, 0.86)); draw_rect(Rect2(r.position, Vector2(5 * u, r.size.y)), CY if lit else Color(0.35, 0.40, 0.44))
func _sheet(r: Rect2, c: Color) -> void:
	if skin: skin.panel(self, r, u); draw_line(r.position + Vector2(18, 54) * u, Vector2(r.end.x - 18 * u, r.position.y + 54 * u), Color(c, 0.8), 2.0 * u); return
	draw_rect(r, Color(0.03, 0.05, 0.07, 0.86)); draw_rect(Rect2(r.position, Vector2(r.size.x, 4 * u)), c)
func _moves(s: Vector2) -> void:
	var LIST_: Array = [LIST, AIR, ROPE, WEAVE][page] if m.court else LIST
	head("MOVES", 0.125); text(raj, Vector2(s.x / 2, s.y * 0.175), "CHANGE YOUR BLOWS. THE BAR UNDER YOUR KNOTS IS SAVED SPEED: IT MAKES A HEAVY ONE STRONGER", 23 * u, AM); var w := minf(s.x * 0.45, 600 * u)
	var n_: int = maxi(8, ceili(LIST_.size() / 2.0)) if LIST_.size() > 10 else 5; var step := minf(80.0, 69.0 * 8.0 / n_)
	for i in LIST_.size():
		var q: Array = LIST_[i]; if m.court and page == 0: q = FORKING.get(q[0], q)
		var x := s.x / 2 - w - 12 * u if i < n_ else s.x / 2 + 12 * u; var y := s.y * 0.205 + (i % n_) * step * u; var lit: bool = m.used.has(q[0]); _row(Rect2(x, y, w, (step - 6) * u), lit); y -= (69 - step) * 0.4 * u
		text(bebas, Vector2(x + 22 * u, y + 28 * u), m.K.NAME.get(q[0], ROPE_NAME[q[0]] if ROPE_NAME.has(q[0]) else "TAKE IT APART"), 31 * u, W if not lit else CY, false); var how: String = q[1]; var hs := fit(raj, how, 23 * u, w * 0.52); text(raj, Vector2(x + w - 16 * u - raj.get_string_size(how, HORIZONTAL_ALIGNMENT_LEFT, -1, int(hs)).x, y + 29 * u), how, hs, AM, false); text(raj, Vector2(x + 22 * u, y + (53 if step > 66 else 49) * u), KINGS.get(q[0], q[2]) if m.court and page == 0 else q[2], 21 * u, Color(0.80, 0.85, 0.88), false)
## what this fight was made of, counted from the rules. No mark, no advice: only what happened
func _report(s: Vector2) -> void:
	var o: Dictionary = m.tally.sum(); head("THIS FIGHT", 0.125); var N: Dictionary = m.K.NAME; var P: Dictionary = m.Boss.Parts.ALL
	text(raj, Vector2(s.x / 2, s.y * 0.175), "%s     TRIES %d     TOP SPEED %d     IN THE AIR %d%%     OPEN %d%%" % [m.hud.clock(o.time), o.tries, int(o.top), int(o.air * 100), int(o.open * 100)], 24 * u, AM); var w := minf(s.x * 0.30, 400 * u); var x0 := s.x / 2 - w * 1.5 - 14 * u; var top := s.y * 0.215
	var rows := [[], [], []]; var b: Array = o.blows.keys(); b.sort_custom(func(p, q): return o.blows[p].dmg > o.blows[q].dmg)
	for k in b.slice(0, 10): rows[0].append([N.get(k, {"iron": "FALLING IRON", "bolt": "ITS OWN BOLT", "crash": "THE WALL", "part": "A PART TORN OFF", "trip": "TRIPPED", "chain": "A CHAIN", "wheel": "A WHEEL", "tusk": "A HORN", "plate": "A PLATE", "armour": "ITS ARMOUR", "steal": "STOLEN CHARGE"}.get(k, str(k).to_upper())), "%d%%" % roundi(o.blows[k].share * 100), o.blows[k].share])
	for q in o.ropes: rows[1].append([["LEFT ROPE CUT", "RIGHT ROPE CUT", "LAST ROPE CUT"][q[0]], m.hud.clock(q[1]), -1.0])
	for q in o.parts: rows[1].append([P[q[0]].name + " OFF", m.hud.clock(q[1]), -1.0])
	for k in o.finish: rows[1].append([{"power": "POWER", "extract": "TORN OUT", "momentum": "LAUNCH"}[k], "x%d" % o.finish[k], -1.0])
	for q in [["tie", "THINGS TIED"], ["switch", "RING TO RING"], ["guard", "MET IT"], ["slip", "SLIPPED BY"], ["steal", "CHARGE STOLEN"], ["choke", "CHOKED"], ["unbound", "UNBOUND"]]: if o[q[0]] > 0: rows[1].append([q[1], "x%d" % o[q[0]], -1.0])
	for k in o.hurt: rows[2].append([m.why_of(k) if m.why_of(k) != "" else str(k).to_upper(), "x%d" % o.hurt[k], -1.0])
	if rows[2].is_empty(): rows[2].append(["NOTHING HIT YOU", "", -1.0])
	var c: Array = o.chain_ways.keys(); c.sort_custom(func(p, q): return p.count(">") > q.count(">")); var chains := []; for k in c.slice(0, 3): chains.append(" > ".join(PackedStringArray(Array(str(k).split(" > ")).slice(-5).map(func(z): return m.hud.STEP.get(z, z.to_upper())))))
	for i in 3:
		var x := x0 + i * (w + 14 * u); _sheet(Rect2(x, top, w, 466 * u), [CY, AM, Color(1.0, 0.36, 0.30)][i]); text(bebas, Vector2(x + 18 * u, top + 42 * u), ["YOUR BLOWS", "WHAT YOU DID", "WHAT HIT YOU"][i], 34 * u, W, false)
		for j in mini(rows[i].size(), 10):
			var q: Array = rows[i][j]; var y := top + (84 + j * 40) * u; if q[2] >= 0: draw_rect(Rect2(x + 18 * u, y + 7 * u, (w - 36 * u) * q[2], 5 * u), Color(CY.r, CY.g, CY.b, 0.8))
			text(raj, Vector2(x + 18 * u, y), q[0], fit(raj, q[0], 23 * u, w - 110 * u), Color(0.92, 0.93, 0.93), false); var vw := raj.get_string_size(q[1], HORIZONTAL_ALIGNMENT_LEFT, -1, int(23 * u)).x; text(raj, Vector2(x + w - 18 * u - vw, y), q[1], 23 * u, CY, false)
	if chains.size(): var x := x0 + 2 * (w + 14 * u) + 18 * u; var y := top + 300 * u; text(bebas, Vector2(x, y), "LONGEST CHAINS", 30 * u, W, false); for i in chains.size(): text(raj, Vector2(x, y + (32 + i * 40) * u), chains[i], fit(raj, chains[i], 21 * u, w - 36 * u), AM, false)
func _tags() -> void:
	for i in items.size(): tag(items[i].r, items[i], i == focus and (not m.hud.touch or i == held), i == held, minf(0.25, i * 0.03) if screen != "join" else 0.0)
