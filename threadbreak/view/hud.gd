extends Control
# What is written over the picture, and the thumbs' buttons. As little as possible: four knots of thread, the beast, the chain of blows, one hint at a time.
var m                            # main
var bebas: Font; var raj: Font
var touch := false
var pads := {}                   # finger -> what it holds
var stick_at := Vector2.ZERO; var stick := Vector2.ZERO; var stick_f := -1
var btn := {}                    # name -> {c, r}
var down := {}; var flash := {}
var hint := ""; var hint_k := 0.0; var bar := 1.0; var bar2 := 1.0; var hurt := 0.0; var word := ""; var word_t := 9.0; var word_c := Color.WHITE; var pops := []
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; bebas = load("res://fonts/bebas-neue-latin-400-normal.woff2"); raj = load("res://fonts/rajdhani-latin-700-normal.woff2")
	touch = DisplayServer.is_touchscreen_available() or OS.has_feature("mobile")
func layout() -> void:
	var s := size; var u := s.y / 720.0; var safe := 26.0 * u
	btn = {"thread": {"c": Vector2(s.x - 132 * u - safe, s.y - 140 * u), "r": 84 * u}, "jump": {"c": Vector2(s.x - 300 * u - safe, s.y - 88 * u), "r": 60 * u}, "hit": {"c": Vector2(s.x - 278 * u - safe, s.y - 238 * u), "r": 60 * u}, "dash": {"c": Vector2(s.x - 108 * u - safe, s.y - 312 * u), "r": 56 * u}}
func say(t: String, c := Color.WHITE) -> void: word = t; word_t = 0; word_c = c
func pop(p: Vector3, t: String, c: Color, s := 30.0) -> void: pops.append({"p": p, "t": t, "c": c, "k": 0.0, "s": s})
func finger(id: int, at: Vector2, on: bool, moved: bool) -> void:
	touch = true; layout()
	if on and not moved:
		var best := ""; var bd := INF
		for k in btn: var d: float = at.distance_to(btn[k].c) / btn[k].r; if d < bd: bd = d; best = k
		if at.x > size.x * 0.45 and bd < 1.75: pads[id] = best; down[best] = true; m.press(best); flash[best] = 1.0
		elif at.x < size.x * 0.5 and stick_f < 0: stick_f = id; stick_at = at; stick = Vector2.ZERO
	elif not on:
		if pads.has(id): down[pads[id]] = false; pads.erase(id)
		if id == stick_f: stick_f = -1; stick = Vector2.ZERO
	elif id == stick_f:
		var r := 78.0 * size.y / 720.0; var d := at - stick_at; if d.length() > r: stick_at = at - d.normalized() * r; d = d.normalized() * r
		stick = d / r; stick.y = -stick.y; if stick.length() < 0.18: stick = Vector2.ZERO
func _text(f: Font, at: Vector2, t: String, s: float, c: Color, center := true) -> void:
	var w := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s)).x; var p := at - Vector2(w / 2 if center else 0.0, 0); draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), int(s * 0.22), Color(0.01, 0.02, 0.03, 0.65 * c.a)); draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), c)
func _process(dt: float) -> void:
	hurt = maxf(0, hurt - dt * 2.2); word_t += dt; for k in flash: flash[k] = maxf(0, flash[k] - dt * 5)
	for i in range(pops.size() - 1, -1, -1): pops[i].k += dt; if pops[i].k > 0.8: pops.remove_at(i)
	queue_redraw()
static func clock(t: float) -> String: return "%d:%05.2f" % [int(t) / 60, fmod(t, 60.0)]
func _draw() -> void:
	if size.y < 60: return
	if m == null or m.pl == null: return
	if m.frames < 6: draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.03, 0.05)); return
	layout(); var s := size; var u := s.y / 720.0; var cy := Color(0.55, 0.93, 1.0)
	if hurt > 0: for i in 5: draw_rect(Rect2(Vector2.ONE * i * 14 * u, s - Vector2.ONE * i * 28 * u), Color(1, 0.12, 0.05, hurt * 0.16 * (1 - i / 5.0)), false, 15 * u)
	if m.mode == "title": _title(s, u); return
	for q in pops: if not m.cam.is_position_behind(q.p): var p: Vector2 = m.cam.unproject_position(q.p) * s / Vector2(m.get_viewport().get_visible_rect().size); var a := 1.0 - maxf(0, q.k - 0.45) / 0.35; _text(bebas, p - Vector2(0, 70 * u * sqrt(q.k)), q.t, q.s * u * (1.0 + 0.6 * maxf(0, 1 - q.k * 9)), Color(q.c.r, q.c.g, q.c.b, a))
	# four knots
	for i in m.T.HEARTS: var c := Vector2((44 + i * 40) * u, 46 * u); var on: bool = i < m.pl.hearts; draw_circle(c, 15 * u, Color(0.02, 0.03, 0.05, 0.6)); draw_arc(c, 11 * u, 0, TAU, 20, Color(1.0, 0.35, 0.22) if on else Color(1, 1, 1, 0.16), 5 * u, true); if on: draw_circle(c, 4.5 * u, Color(1.0, 0.75, 0.6))
	# the chain
	var n: int = m.pl.air_n; if n > 0: var c: Color = m.Yarn.tone(n); _text(bebas, Vector2(s.x / 2, (150 if hint_k < 0.05 else 262) * u), "AIR x%d" % n, (34 + mini(n, 8) * 3) * u, c)
	if m.boss.on or m.boss.st == "die" and m.boss.t < 1.5:
		var k: float = m.boss.hp / m.Boss.HP; bar = lerpf(bar, k, 0.35); bar2 = move_toward(bar2, k, 0.004) if bar2 > k else k; var w := minf(560 * u, s.x * 0.5); var x := (s.x - w) / 2; var y := 40 * u
		draw_rect(Rect2(x - 4 * u, y - 4 * u, w + 8 * u, 20 * u), Color(0.01, 0.02, 0.03, 0.7)); draw_rect(Rect2(x, y, w * bar2, 12 * u), Color(1, 0.85, 0.6, 0.75)); draw_rect(Rect2(x, y, w * bar, 12 * u), Color(1.0, 0.36, 0.14)); for q in [0.33, 0.66]: draw_rect(Rect2(x + w * q - u, y, 2 * u, 12 * u), Color(0, 0, 0, 0.6))
		_text(raj, Vector2(s.x / 2, y + 38 * u), "THE STAMPEDE", 20 * u, Color(1, 0.9, 0.8, 0.85))
	if m.boss.on:      # he is outside the picture: an arrow where he will come from
		var q: Vector2 = m.cam.unproject_position(Vector3(m.boss.x, m.boss.y + 2, 0)) * s / Vector2(m.get_viewport().get_visible_rect().size); var side := -1.0 if q.x < -40 * u else 1.0 if q.x > s.x + 40 * u else 0.0
		if side != 0: var hot: bool = m.boss.st in ["tell_charge", "charge"]; var a2 := 0.55 + 0.45 * sin(Time.get_ticks_msec() * (0.03 if hot else 0.008)); var c2 := Vector2((s.x if side > 0 else 0.0) - side * 34 * u, clampf(q.y, 120 * u, s.y - 330 * u)); draw_colored_polygon(PackedVector2Array([c2 + Vector2(side * 24, 0) * u, c2 + Vector2(-side * 14, -26) * u, c2 + Vector2(-side * 14, 26) * u]), Color(1, 0.3, 0.12, a2 if hot else a2 * 0.6))
	_text(raj, Vector2(s.x - 126 * u, 52 * u), clock(m.clock), 24 * u, Color(1, 1, 1, 0.75), false)
	if word_t < 1.5: var a := minf(1, (1.5 - word_t) * 3); _text(bebas, Vector2(s.x / 2, s.y * 0.36), word, (84 + 60 * maxf(0, 0.12 - word_t) / 0.12) * u, Color(word_c.r, word_c.g, word_c.b, a))
	hint_k = move_toward(hint_k, 1.0 if m.hint != "" else 0.0, 0.06); if m.hint != "": hint = m.hint
	if hint_k > 0.01 and m.HINT.has(hint): var t: Array = m.HINT[hint]; _text(bebas, Vector2(s.x / 2, s.y * 0.235), t[0], 40 * u, Color(1, 1, 1, hint_k)); _text(raj, Vector2(s.x / 2, s.y * 0.235 + 32 * u), t[2] if touch else t[3] if m.pad else t[1], 24 * u, Color(cy.r, cy.g, cy.b, hint_k * 0.95))
	if m.mode == "win": _win(s, u)
	elif touch: _thumbs(u)
func _thumbs(u: float) -> void:
	var want: String = {"thread": "thread", "again": "thread", "zip": "dash", "jump": "jump", "break": "dash"}.get(m.hint, "")
	for k in btn:
		var b = btn[k]; var on: bool = down.get(k, false); var ready := true; var c := Color(0.62, 0.92, 1.0)
		if k == "thread": ready = m.pl.aim != null or m.pl.a != null
		if k == "dash": ready = m.pl.dash_ok or m.pl.a != null; if m.pl.a: c = Color(1.0, 0.74, 0.25)
		var a := (0.85 if on else 0.5) if ready else 0.2; var pulse := 1.0 + (0.07 * sin(Time.get_ticks_msec() * 0.009) if k == want else 0.0); var r: float = b.r * pulse * (0.94 if on else 1.0)
		draw_circle(b.c, r, Color(0.02, 0.05, 0.08, 0.38 + 0.3 * float(on))); draw_arc(b.c, r, 0, TAU, 40, Color(c.r, c.g, c.b, a if k != want else 0.95), 4 * u, true); _icon(k, b.c, r * 0.5, Color(1, 1, 1, a + 0.1), u)
	if stick_f >= 0: draw_arc(stick_at, 78 * u, 0, TAU, 40, Color(1, 1, 1, 0.22), 3 * u, true); draw_circle(stick_at + Vector2(stick.x, -stick.y) * 78 * u, 32 * u, Color(0.7, 0.93, 1.0, 0.5))
	else: draw_arc(Vector2(160 * u, size.y - 150 * u), 60 * u, 0, TAU, 40, Color(1, 1, 1, 0.12), 3 * u, true); _text(raj, Vector2(160 * u, size.y - 143 * u), "MOVE", 20 * u, Color(1, 1, 1, 0.3))
func _icon(k: String, c: Vector2, r: float, col: Color, u: float) -> void:
	var w := 5.5 * u
	match k:
		"thread": draw_arc(c + Vector2(r * 0.5, -r * 0.62), r * 0.32, 0, TAU, 20, col, w, true); draw_polyline(PackedVector2Array([c + Vector2(r * 0.28, -r * 0.36), c + Vector2(-r * 0.1, r * 0.25), c + Vector2(-r * 0.7, r * 0.75)]), col, w, true)
		"jump": draw_polyline(PackedVector2Array([c + Vector2(-r * 0.7, r * 0.1), c + Vector2(0, -r * 0.65), c + Vector2(r * 0.7, r * 0.1)]), col, w, true); draw_line(c + Vector2(0, -r * 0.55), c + Vector2(0, r * 0.75), col, w, true)
		"dash": for i in 2: var o := Vector2((i - 0.65) * r * 0.75, 0); draw_polyline(PackedVector2Array([c + o + Vector2(-r * 0.25, -r * 0.6), c + o + Vector2(r * 0.4, 0), c + o + Vector2(-r * 0.25, r * 0.6)]), col, w, true)
		"hit": draw_arc(c + Vector2(-r * 0.5, r * 0.35), r * 1.05, -1.45, 0.35, 20, col, w * 1.5, true); draw_line(c + Vector2(-r * 0.55, r * 0.5), c + Vector2(r * 0.15, -r * 0.2), col, w, true)
func _title(s: Vector2, u: float) -> void:
	draw_rect(Rect2(Vector2.ZERO, s), Color(0.01, 0.02, 0.03, 0.34)); var y := s.y * 0.40; _text(bebas, Vector2(s.x / 2, y), "THREADBREAK", 150 * u, Color.WHITE)
	var w := bebas.get_string_size("THREADBREAK", HORIZONTAL_ALIGNMENT_LEFT, -1, int(150 * u)).x; var pts := PackedVector2Array(); for i in 41: var k := i / 40.0; pts.append(Vector2(s.x / 2 - w / 2 + w * k, y + 26 * u + sin(k * PI) * 16 * u + sin(k * 26 + Time.get_ticks_msec() * 0.004) * 1.6 * u))
	draw_polyline(pts, Color(0.4, 0.9, 1.0, 0.25), 9 * u, true); draw_polyline(pts, Color(0.75, 0.97, 1.0), 3 * u, true); _text(raj, Vector2(s.x / 2, y + 88 * u), "DON'T TOUCH THE FLOOR", 28 * u, Color(1.0, 0.75, 0.35))
	var a := 0.6 + 0.4 * sin(Time.get_ticks_msec() * 0.005); _text(bebas, Vector2(s.x / 2, s.y * 0.72), "TAP TO START" if touch else "PRESS ANY KEY", 52 * u, Color(1, 1, 1, a))
	if m.best > 0: _text(raj, Vector2(s.x / 2, s.y * 0.72 + 44 * u), "BEST  " + clock(m.best), 26 * u, Color(0.6, 0.93, 1.0))
	if not touch: _text(raj, Vector2(s.x / 2, s.y - 34 * u), "A D move    SPACE jump    K or right mouse: thread    L or shift: dash    J or left mouse: hit", 21 * u, Color(1, 1, 1, 0.6))
func _win(s: Vector2, u: float) -> void:
	var k := clampf(m.win_t * 2, 0, 1); draw_rect(Rect2(Vector2(0, s.y * 0.22), Vector2(s.x, s.y * 0.56)), Color(0.01, 0.02, 0.03, 0.66 * k)); _text(bebas, Vector2(s.x / 2, s.y * 0.40), "THE BEAST IS DOWN", 92 * u, Color(1, 0.8, 0.4, k)); _text(bebas, Vector2(s.x / 2, s.y * 0.53), clock(m.clock), 74 * u, Color(1, 1, 1, k))
	_text(raj, Vector2(s.x / 2, s.y * 0.60), ("NEW BEST" if m.new_best else "BEST  " + clock(m.best)) + "     FALLS  %d     LONGEST CHAIN  x%d" % [m.pl.deaths, m.chain], 26 * u, Color(0.6, 0.93, 1.0, k)); if m.win_t > 1.2: _text(bebas, Vector2(s.x / 2, s.y * 0.72), "TAP: AGAIN" if touch else "ANY KEY: AGAIN", 42 * u, Color(1, 1, 1, 0.6 + 0.4 * sin(m.win_t * 5)))
