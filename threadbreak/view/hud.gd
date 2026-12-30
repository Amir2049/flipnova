extends Control
# What is written over the picture, and the thumbs' buttons. As little as possible: four knots of thread, the beast, the chain of blows, one hint at a time.
var m                            # main
var bebas: Font; var raj: Font
## how it is drawn in PAINT+ (view/hud_plus.gd), or nothing: the plain way below
var skin = null; var plain := []
func dress(q) -> void:
	if plain.is_empty(): plain = [bebas, raj]
	if skin: skin.gone()
	if m and m.menu: m.menu.dress(q)
	skin = q; bebas = q.big if q else plain[0]; raj = q.small if q else plain[1]
var touch := false
var pads := {}                   # finger -> what it holds
var stick_at := Vector2.ZERO; var stick := Vector2.ZERO; var stick_f := -1
var btn := {}                    # name -> {c, r}
var down := {}; var flash := {}
var inset := Vector2.ZERO; var hint := ""; var hint_k := 0.0; var bar := 1.0; var bar2 := 1.0; var hurt := 0.0; var word := ""; var word_t := 9.0; var word_c := Color.WHITE; var pops := []; var place_k := 0.0; var air_was := 0; var air_k := 0.0; var bar_t := 0.0; var was_first := true; var named := ""; var named_t := 9.0
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; bebas = load("res://fonts/bebas-neue-latin-400-normal.woff2"); raj = load("res://fonts/rajdhani-latin-700-normal.woff2")
	touch = DisplayServer.is_touchscreen_available() or OS.has_feature("mobile")
func pause_at() -> Vector2: return Vector2(size.x - 52 * size.y / 720.0 - inset.y, 48 * size.y / 720.0)
## what the notch and the round corners take away, left (x) and right (y), beyond the margin everything has anyway. --notch=0.05 tries it here (part of the width)
func _cut() -> void:
	var cut := Vector2.ZERO; var win := Vector2(DisplayServer.window_get_size()); var try_: float = float(m._arg("--notch=", "0"))
	if OS.has_feature("mobile") and win.x > 0: var safe := DisplayServer.get_display_safe_area(); if safe.size.x > 0: cut = Vector2(clampf(safe.position.x / win.x, 0, 0.12), clampf((win.x - safe.end.x) / win.x, 0, 0.12))
	if try_ > 0: cut = Vector2(try_, try_)
	var have := 20.0 * size.y / 720.0; inset = Vector2(maxf(0, cut.x * size.x - have), maxf(0, cut.y * size.x - have))
func layout() -> void:
	var s := size; var u := s.y / 720.0; _cut(); var safe := 26.0 * u + maxf(0, inset.y - 44 * u)
	btn = {"thread": {"c": Vector2(s.x - 132 * u - safe, s.y - 140 * u), "r": 84 * u}, "jump": {"c": Vector2(s.x - 300 * u - safe, s.y - 88 * u), "r": 60 * u}, "hit": {"c": Vector2(s.x - 278 * u - safe, s.y - 238 * u), "r": 60 * u}, "dash": {"c": Vector2(s.x - 108 * u - safe, s.y - 312 * u), "r": 56 * u}}
	if m and m.prefs: for k in btn: btn[k].c = held_in(btn[k].c + m.prefs.spots.get(k, Vector2.ZERO) * u, btn[k].r)      # where he put them himself
## a button stays on the right half and in the picture
func held_in(c: Vector2, r: float) -> Vector2: var u := size.y / 720.0; return Vector2(clampf(c.x, size.x * 0.5 + r, size.x - r - 8 * u - inset.y), clampf(c.y, 110 * u + r, size.y - r - 8 * u))
## AIM BY DRAGGING (a choice): finger on the big button and pull: the ring that would be taken lights up; let go = throw, pull down = no
var pull := Vector2.ZERO; var pull_f := -1; var pull_at := Vector2.ZERO; var pull_no := false; var pull_t := 0.0
func aiming() -> bool: return pull.length() > 0.4 and (pull_f >= 0 or pull_t > 0)
func _pull(at: Vector2) -> void: var d := (at - pull_at) / (70.0 * size.y / 720.0); pull_no = d.y > 0.5 and d.y > absf(d.x); pull = Vector2.ZERO if pull_no else Vector2(d.x, -d.y).limit_length(1.0)
func fresh() -> void: hint_k = 0; hurt = 0; word_t = 9; pops.clear(); named_t = 9; link_t = 9.0; knot_n = 0; bar = 1; bar2 = 1; place_k = 0; let_go()
func let_go() -> void: pads.clear(); down.clear(); stick_f = -1; stick = Vector2.ZERO; pull_f = -1; pull = Vector2.ZERO; pull_t = 0.0; pull_no = false
func blow(k: String) -> void:
	if not quiet: named = k; named_t = 0.0
func say(t: String, c := Color.WHITE) -> void: word = t; word_t = 0; word_c = c
const PAIN := Color("FFE3DA")
## a word in the picture. Two never stand on each other: the bigger one stays, what hurt him is always said
func pop(p: Vector3, t: String, c: Color, s := 30.0) -> void:
	for i in range(pops.size() - 1, -1, -1):
		var q: Dictionary = pops[i]
		if q.has("v") or absf(q.p.x - p.x) > 6.5 or absf(q.p.y - p.y) > 3.0: continue
		if c != PAIN and q.k < 0.45 and (q.c == PAIN or q.s > s): return
		pops.remove_at(i)
	pops.append({"p": p, "t": t, "c": c, "k": 0.0, "s": s})
## how much a blow took: beside the place of the blow, on the side where neither he nor his ring is, and blows that follow each other add up in one number
var quiet := false      # --bare
func took(p: Vector2, side: float, v: float, c: Color) -> void:
	if quiet: return
	if not pops.is_empty() and pops[-1].has("v") and pops[-1].k < 0.30: var q = pops[-1]; q.v += v; q.t = str(int(round(q.v))); q.k = 0.0; q.c = c; q.s = 30 + minf(18, q.v * 0.5); return
	pops.append({"p": Vector3(p.x + side * 2.3, p.y + 0.5, 1), "t": str(int(round(v))), "c": c, "k": 0.0, "s": 30 + minf(18, v * 0.5), "v": v})
func finger(id: int, at: Vector2, on: bool, moved: bool) -> void:
	touch = true; layout()
	if on and not moved and at.distance_to(pause_at()) < 62 * size.y / 720.0: m.pause(); return
	if on and not moved:
		var best := ""; var bd := INF
		for k in btn:
			if k == "hit" and m.kind == "race": continue
			var d: float = at.distance_to(btn[k].c) / btn[k].r; if d < bd: bd = d; best = k
		if best == "thread" and at.x > size.x * 0.45 and bd < 1.75 and m.prefs.drag and m.pl and m.pl.a == null and not m.latch.on: pull_f = id; pull_at = at; pull = Vector2.ZERO; pull_no = false; flash[best] = 1.0
		elif at.x > size.x * 0.45 and bd < 1.75: pads[id] = best; down[best] = true; m.press(best); flash[best] = 1.0
		elif at.x < size.x * 0.5 and stick_f < 0: stick_f = id; stick_at = at; stick = Vector2.ZERO
	elif not on:
		if id == pull_f: pull_f = -1; pull_t = 0.35; if not pull_no: m.press("thread")
		if pads.has(id): down[pads[id]] = false; pads.erase(id)
		if id == stick_f: stick_f = -1; stick = Vector2.ZERO
	elif id == pull_f: _pull(at)
	elif id == stick_f:
		var r := 78.0 * size.y / 720.0; var d := at - stick_at; if d.length() > r: stick_at = at - d.normalized() * r; d = d.normalized() * r
		stick = even(d / r)
## a thumb never moves quite level: what is nearly level is level, and full speed comes before the edge
static func even(q: Vector2) -> Vector2:
	var l := q.length(); if l < 0.18: return Vector2.ZERO
	var o := Vector2(q.x, -q.y) / l * minf(1.0, l * 1.3); if absf(o.y) < absf(o.x) * 0.62: o = Vector2(signf(o.x) * o.length(), 0)
	return o
func _text(f: Font, at: Vector2, t: String, s: float, c: Color, center := true) -> void:
	var w := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s)).x; var p := at - Vector2(w / 2 if center else 0.0, 0); draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), int(s * (0.34 if m.art else 0.22)), Color(0.05, 0.05, 0.12, 0.95 * c.a) if m.art else Color(0.01, 0.02, 0.03, 0.65 * c.a)); draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), c)
var step_ := 0.0167      # how long the last picture stood: what is timed while drawing counts with it, not with a sixtieth
func _process(dt: float) -> void:
	step_ = dt; tale_t += dt
	pull_t = maxf(0, pull_t - dt); hurt = maxf(0, hurt - dt * 2.2); word_t += dt; for k in flash: flash[k] = maxf(0, flash[k] - dt * 5)
	for i in range(pops.size() - 1, -1, -1): pops[i].k += dt; if pops[i].k > 0.8: pops.remove_at(i)
	queue_redraw()
static func clock(t: float) -> String: return "%d:%05.2f" % [int(t) / 60, fmod(t, 60.0)]
func _draw() -> void:
	if size.y < 60: return
	if m == null or m.pl == null: return
	if m.frames < 6: draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.03, 0.05)); return
	if skin: skin.begin()
	_body(); if skin: skin.finish()
	if m.curtain > 0: _curtain(m.curtain)
## between two places: dark comes down along a thread
func _curtain(k: float) -> void:
	var y := size.y * minf(1, k * 1.02); draw_rect(Rect2(0, 0, size.x, y), Color(0.02, 0.03, 0.05)); if k < 1: draw_line(Vector2(0, y), Vector2(size.x, y), Color(0.75, 0.97, 1.0, 0.9), 3 * size.y / 720.0)
	if k >= 1 and m.load_wait: _text(raj, size / 2, "WAITING FOR YOUR FRIEND", 30 * size.y / 720.0, Color(0.6, 0.93, 1.0))
func _body() -> void:
	layout(); var s := size; var u := s.y / 720.0; var cy := Color(0.55, 0.93, 1.0)
	if hurt > 0 and m.prefs.flash: for i in 5: draw_rect(Rect2(Vector2.ONE * i * 14 * u, s - Vector2.ONE * i * 28 * u), Color(1, 0.12, 0.05, hurt * 0.16 * (1 - i / 5.0)), false, 15 * u)
	if m.mode == "title": return
	if m.intro > 0 or m.heaven and m.heaven.filming() and not (m.mode == "win" and m.win_t > 0): _film(s, u); return
	for q in pops: if not m.cam.is_position_behind(q.p): var p: Vector2 = m.cam.unproject_position(q.p) * s / Vector2(m.get_viewport().get_visible_rect().size); var a := 1.0 - maxf(0, q.k - 0.45) / 0.35; p.y = maxf(p.y, 252 * u) if m.hint != "" and absf(p.x - s.x / 2) < 330 * u and m.boss and m.boss.on else p.y; var at := p - Vector2(0, 34 * u * sqrt(q.k)); var z: float = q.s * u * (1.0 + 0.35 * maxf(0, 1 - q.k * 9)); _pop(at, q, z, a, u)
	if m.kind == "race": _race(s, u)
	else: _fight(s, u, cy)
	_say(s, u, cy)
func _pop(at: Vector2, q: Dictionary, z: float, a: float, u: float) -> void:
	if skin: skin.number(at, q.t, z, Color(q.c.r, q.c.g, q.c.b, a), q.k, q.has("v") and q.v >= 60, u)
	else: _text(bebas, at, q.t, z, Color(q.c.r, q.c.g, q.c.b, a))
## where the big word stands (part of the height). he = the hero in the picture, 0 to 1. Where he flies through it, it makes room and stays there until he is well away
func word_at(he: Vector2, now: float) -> float:
	if absf(he.x - 0.5) > 0.30: return now
	if now < 0.5: return 0.66 if he.y > 0.20 and he.y < 0.48 else 0.36
	return 0.36 if he.y > 0.54 else now
var word_y := 0.36
func _word(s: Vector2, z: float, a: float, u: float) -> void:
	if word_t < 0.02: word_y = 0.36
	if m and m.mode == "play" and m.intro <= 0.0: word_y = word_at(on_screen(Vector3(m.pl.p.x, m.pl.p.y, 0)) / s, word_y)
	if skin: skin.word(Vector2(s.x / 2, s.y * word_y), word, z * 0.9, Color(word_c.r, word_c.g, word_c.b, a), u)
	else: _text(bebas, Vector2(s.x / 2, s.y * word_y), word, z, Color(word_c.r, word_c.g, word_c.b, a))
func _mine(u: float) -> void:
	for i in m.pl.most: var c := Vector2((44 + i * 40) * u + inset.x, 46 * u); var on: bool = i < m.pl.hearts; draw_circle(c, 15 * u, Color(0.02, 0.03, 0.05, 0.6)); draw_arc(c, 11 * u, 0, TAU, 20, Color("FF5049") if on else Color(1, 1, 1, 0.16), 5 * u, true); if on: draw_circle(c, 4.5 * u, Color(1.0, 0.75, 0.6))
	var n: int = m.pl.flow; if n > 0: var c: Color = m.Yarn.tone(n); _text(bebas, Vector2(28 * u + inset.x, 152 * u), "x%d" % n, (46 + mini(n, 8) * 2 + 14 * air_k) * u, c, false)
	if named_t < 1.6: var c: Color = m.Yarn.tone(n); _text(raj, Vector2(30 * u + inset.x, 174 * u), m.K.NAME.get(named, "") + ("  WORN" if m.pl.dull >= 2 else ""), 20 * u, Color(c.r, c.g, c.b, minf(1, (1.6 - named_t) * 3) * 0.95), false)      # what it was called: so he learns that there are different ones
func _fight(s: Vector2, u: float, _cy: Color) -> void:
	# four knots
	if skin: skin.mine(u)
	else: _mine(u)
	# the chain: under his knots, out of the way of the hand and the ring
	var n: int = m.pl.flow; if n != air_was: air_k = 1.0 if n > air_was else 0.0; air_was = n
	air_k = maxf(0, air_k - 0.06); named_t += step_
	_saved(u); _knots(u); _last(s, u); _linked(s, u)
	if m.boss.on and not skin: var k: float = 1.0 - clampf(m.pl.trap_cd / m.K.TRAP_REST, 0, 1); var c := Vector2((60 + m.pl.most * 40) * u + inset.x, 46 * u); var cc := Color(0.39, 0.96, 1.0) if k >= 1 else Color(0.5, 0.6, 0.65); draw_circle(c, 15 * u, Color(0.02, 0.03, 0.05, 0.6)); draw_arc(c, 13 * u, -PI / 2, -PI / 2 + TAU * k, 24, Color(cc.r, cc.g, cc.b, 0.9 if k >= 1 else 0.4), 2.5 * u, true); draw_line(c + Vector2(-8, 3) * u, c + Vector2(8, 3) * u, cc, 2.5 * u); for sx in [-8.0, 8.0]: draw_line(c + Vector2(sx, -4) * u, c + Vector2(sx, 6) * u, cc, 3 * u)      # the trap: there again?
	if m.court and skin: skin.ropes(s, u)
	elif m.court: _ropes(s, u)
	elif m.boss.on or m.boss.st == "die" and m.boss.t < 1.5:
		var k: float = m.boss.hp / m.boss.HP; if k < bar - 0.0005: bar_t = 0.35
		bar = k; bar_t = maxf(0, bar_t - step_); if bar2 < k: bar2 = k
		if bar_t <= 0: bar2 = move_toward(bar2, k, 0.006)
		var w := minf(520 * u, s.x * 0.44); var x := (s.x - w) / 2; var y := 52 * u; var skew := 7 * u; var strip := func(a: float, b: float, c: Color) -> void: if b > a: draw_colored_polygon(PackedVector2Array([Vector2(x + w * a + skew, y), Vector2(x + w * b + skew, y), Vector2(x + w * b, y + 13 * u), Vector2(x + w * a, y + 13 * u)]), c)
		draw_colored_polygon(PackedVector2Array([Vector2(x - 6 * u + skew * 1.4, y - 5 * u), Vector2(x + w + 8 * u + skew, y - 5 * u), Vector2(x + w + 6 * u - skew * 0.4, y + 18 * u), Vector2(x - 8 * u, y + 18 * u)]), Color(0.02, 0.04, 0.06, 0.82))
		strip.call(k, bar2, Color("FFD29A")); strip.call(0.0, k, Color("FF5049")); for q in [0.33, 0.66]: draw_line(Vector2(x + w * q + skew, y), Vector2(x + w * q, y + 13 * u), Color(0.02, 0.04, 0.06), 3 * u)
		var bal: float = m.boss.stg / m.boss.N.full; var down: bool = m.boss.st == "stagger"; if down: bal = clampf(1.0 - m.boss.t / m.boss.down_for(), 0, 1)      # its balance: when this is full it falls
		var y2 := y + 24 * u; var w2 := w * 0.72; var x2 := (s.x - w2) / 2; draw_line(Vector2(x2, y2), Vector2(x2 + w2, y2), Color(0.02, 0.04, 0.06, 0.8), 9 * u); if bal > 0.01: var full: bool = down or bal > 0.8 and fmod(Time.get_ticks_msec() * 0.001, 0.2) < 0.1; draw_line(Vector2(s.x / 2 - w2 / 2 * bal, y2), Vector2(s.x / 2 + w2 / 2 * bal, y2), Color.WHITE if full else Color("FFD35C") if m.boss.tough <= 0 else Color("8C8468"), 5 * u)
		_text(raj, Vector2(s.x / 2, y - 14 * u), "THE STAMPEDE", 20 * u, Color("F2EBDD"))
	_bar(s, u)
	if m.boss.on and m.court == null:      # he is outside the picture: an arrow where he will come from
		var q: Vector2 = m.cam.unproject_position(Vector3(m.boss.x, m.boss.y + 2, 0)) * s / Vector2(m.get_viewport().get_visible_rect().size); var side := -1.0 if q.x < -40 * u else 1.0 if q.x > s.x + 40 * u else 0.0
		if side != 0: var hot: bool = m.boss.st in ["tell_charge", "charge"]; var a2 := 0.55 + 0.45 * sin(Time.get_ticks_msec() * (0.03 if hot else 0.008)); var c2 := Vector2((s.x if side > 0 else 0.0) - side * 34 * u, clampf(q.y, 120 * u, s.y - 330 * u)); draw_colored_polygon(PackedVector2Array([c2 + Vector2(side * 24, 0) * u, c2 + Vector2(-side * 14, -26) * u, c2 + Vector2(-side * 14, 26) * u]), Color(1, 0.3, 0.12, a2 if hot else a2 * 0.6))
	if skin: skin.time(s, u, clock(m.clock))
	else: _text(raj, Vector2(s.x - 196 * u - inset.y, 57 * u), clock(m.clock), 26 * u, Color(0.95, 0.92, 0.87, 0.9), false)
	if m.mode == "win" and m.menu.screen in ["", "beastwin", "skywin", "result"]: _win(s, u)      # another page on top: the words of this one go
## there is no life bar: there are three ropes, one over each hand and one over the crown. What is left of each is as long as it is thick
var rope_was := [1.0, 1.0, 1.0]
func _ropes(s: Vector2, u: float) -> void:
	var b = m.boss; if not (b.on or b.st == "die" and b.t < 1.5): rope_was = [1.0, 1.0, 1.0]; return
	var w := minf(178 * u, s.x * 0.155); var y := 50 * u; var gap := 26 * u
	for q in 3:
		var i: int = [0, 2, 1][q]; var l = b.limbs[i]; var k: float = l.hp / l.HP; var cx := s.x / 2 + (q - 1) * (w + gap); var x := cx - w / 2; rope_was[i] = move_toward(rope_was[i], k, 0.008) if rope_was[i] > k else k; var live: bool = not l.cut and (i < 2 or b.phase >= 2); var hot: bool = live and b.on and b.open() and (b.cur == l or l.limp); var on := 0.75 + 0.25 * sin(Time.get_ticks_msec() * 0.02) if hot else 1.0
		draw_line(Vector2(x - 5 * u, y), Vector2(x + w + 5 * u, y), Color(0.02, 0.04, 0.06, 0.82), 20 * u)
		if l.cut:      # two ends that hang
			for sx in [0.0, 1.0]: var e0 := Vector2(x + w * sx, y); var d := 1.0 if sx == 0 else -1.0; draw_line(e0, e0 + Vector2(d * w * 0.20, 0), Color("6E5A40"), 6 * u); for f in 3: draw_line(e0 + Vector2(d * w * 0.20, 0), e0 + Vector2(d * (w * 0.20 + 12 * u), (f - 1) * 6 * u + 3 * u), Color("8A7250"), 1.6 * u)
			_text(bebas, Vector2(cx, y + 8 * u), "CUT", 22 * u, Color("FFD35C")); continue
		var half := w / 2 * k; var c := Color("FFB45A") if hot else Color("D89A55") if live else Color(0.5, 0.45, 0.38, 0.6); c = Color(c.r * on, c.g * on, c.b * on, c.a)
		if rope_was[i] > k + 0.002: draw_line(Vector2(cx - w / 2 * rope_was[i], y), Vector2(cx + w / 2 * rope_was[i], y), Color("FFF0D0"), 9 * u)
		draw_line(Vector2(x, y), Vector2(x + w, y), Color(c.r, c.g, c.b, 0.35), 2 * u); draw_line(Vector2(cx - half, y), Vector2(cx + half, y), c, 10 * u); var n := int(half * 2 / (9 * u)); for j in n: var px := cx - half + (j + 0.3) * 9 * u; draw_line(Vector2(px, y + 5 * u), Vector2(px + 5 * u, y - 5 * u), Color(0.20, 0.11, 0.05, 0.75), 2 * u)      # it is a rope: strands
		var ic := Vector2(cx, y + 24 * u); var cc := Color(0.95, 0.92, 0.87, 0.95 if live else 0.4)
		if i == 2: draw_polyline(PackedVector2Array([ic + Vector2(-11, 7) * u, ic + Vector2(-13, -6) * u, ic + Vector2(-6, 0) * u, ic + Vector2(0, -9) * u, ic + Vector2(6, 0) * u, ic + Vector2(13, -6) * u, ic + Vector2(11, 7) * u, ic + Vector2(-11, 7) * u]), cc, 2.4 * u, true)
		else: var d := 1.0 if i == 0 else -1.0; draw_line(ic + Vector2(-12 * d, 1) * u, ic + Vector2(0, 1) * u, cc, 8 * u); for f in 3: draw_line(ic + Vector2(0, -2 + f * 3.4) * u, ic + Vector2(12 * d, -3 + f * 4) * u, cc, 2.2 * u)
	var bal: float = b.stg / b.N.full; var down: bool = b.st == "stagger"; if down: bal = clampf(1.0 - b.t / b.down_for(), 0, 1)
	var y2 := y + 44 * u; var w2 := w * 1.6; draw_line(Vector2(s.x / 2 - w2 / 2, y2), Vector2(s.x / 2 + w2 / 2, y2), Color(0.02, 0.04, 0.06, 0.8), 8 * u); if bal > 0.01: var full: bool = down or bal > 0.8 and fmod(Time.get_ticks_msec() * 0.001, 0.2) < 0.1; draw_line(Vector2(s.x / 2 - w2 / 2 * bal, y2), Vector2(s.x / 2 + w2 / 2 * bal, y2), Color.WHITE if full else Color("FFD35C") if b.tough <= 0 else Color("8C8468"), 4.5 * u)
	if b.fight_t < 6: _text(raj, Vector2(s.x / 2, y - 16 * u), m.court.NAMES[b.grade], 20 * u, Color("F2EBDD"))      # after that everybody knows who he is
## what he has saved up: a thin bar under his knots, a notch where it buys a second dash, gold when a heavy blow takes it
var saved := 0.0; var saved_k := 0.0
func _saved(u: float) -> void:
	var k: float = m.pl.bank / 100.0; if k > saved + 0.02: saved_k = 1.0
	saved = k; saved_k = maxf(0, saved_k - 0.05); if skin: skin.saved(u, k, saved_k); return
	if k <= 0.01: return
	var a := Vector2(29 * u + inset.x, 71 * u); var w := 150 * u; draw_line(a - Vector2(3 * u, 0), a + Vector2(w + 3 * u, 0), Color(0.02, 0.04, 0.06, 0.75), 11 * u); draw_line(a, a + Vector2(w * k, 0), (Color("FFD35C") if k >= 0.5 else Color("F2EBDD")).lerp(Color.WHITE, saved_k * 0.6), (5 + 3 * saved_k) * u)
	for q in [m.K.DASH_COST / 100.0, 0.5]: draw_line(a + Vector2(w * q, -5 * u), a + Vector2(w * q, 5 * u), Color(0.02, 0.04, 0.06), 2.5 * u)
## five knots: every kind of skill ties one. With the fifth he is UNBOUND, and the same row runs out like a clock
var knot_k := 0.0; var knot_n := 0
func _knots(u: float) -> void:
	var pl = m.pl; var n: int = pl.feats.size(); if n > knot_n: knot_k = 1.0
	knot_n = n; knot_k = maxf(0, knot_k - 0.05); if n == 0 and pl.free_t <= 0: return
	var free: bool = pl.free_t > 0; var k: float = pl.free_t / m.K.FREE_T; var need: int = m.K.FEATS; var a := Vector2(37 * u + inset.x, 92 * u); draw_line(a, a + Vector2((need - 1) * 30 * u, 0), Color(0.02, 0.04, 0.06, 0.7), 5 * u)
	for i in need:
		var c := a + Vector2(i * 30 * u, 0); var on: bool = i < n or free and i < k * need; var r := (8.5 + (4.0 * knot_k if i == n - 1 else 0.0)) * u; var d := func(q: float) -> PackedVector2Array: return PackedVector2Array([c + Vector2(0, -q), c + Vector2(q, 0), c + Vector2(0, q), c + Vector2(-q, 0)])
		draw_colored_polygon(d.call(r + 3 * u), Color(0.02, 0.04, 0.06, 0.8)); draw_colored_polygon(d.call(r), (Color("64F5FF") if free else Color("FFD35C")) if on else Color(1, 1, 1, 0.14))
	if free: _text(raj, a + Vector2((need - 1) * 30 * u + 20 * u, 8 * u), "UNBOUND", 20 * u, Color("64F5FF"), false)
## it lies there: three ways to end it, said once for each fall
const LAST := [["POWER", "fin_power", ["hold %hit", "hold the blade", "hold X"], "a heavy blow"], ["TEAR", "fin_extract", ["%thread, then %hit", "big button, then blade", "R2, then X"], "takes a part off"], ["LAUNCH", "fin_momentum", ["from high: down, %hit", "from high: down, blade", "from high: down, X"], "throws you up"]]
var last_k := 0.0
func _last(s: Vector2, u: float) -> void:
	last_k = move_toward(last_k, 1.0 if m.hint == "last" else 0.0, 0.10 if m.hint == "" else 0.25); if last_k <= 0.01 or m.menu.screen != "": return
	var big := 1.2 if touch else 1.0; var w := 214 * big * u; for i in 3:
		var q: Array = LAST[i]; var x := s.x / 2 + (i - 1) * w; var y := 112 * u; var old: bool = m.prefs.known.get(q[1], 0) >= 3; var a := last_k * (0.75 if old else 1.0); draw_rect(Rect2(x - w / 2 + 5 * u, y, w - 10 * u, (62 if old else 84) * big * u), Color(0.02, 0.04, 0.06, 0.66 * last_k)); draw_rect(Rect2(x - w / 2 + 5 * u, y, w - 10 * u, 3 * u), Color(1.0, 0.83, 0.36, a))
		_text(bebas, Vector2(x, y + 29 * big * u), q[0], 30 * big * u, Color(1.0, 0.83, 0.36, a)); _text(raj, Vector2(x, y + 51 * big * u), keyed(q[2][1 if touch else 2 if m.pad else 0]), 19 * big * u, Color(0.6, 0.93, 1.0, a)); if not old: _text(raj, Vector2(x, y + 73 * big * u), q[3], 18 * big * u, Color(0.95, 0.92, 0.87, a))
## one thing led to another: what, in its order, for two seconds
const STEP := {"tie": "TIED", "snap": "SNAPPED", "trip": "TRIPPED", "drop": "IRON DOWN", "iron": "IRON HIT", "plate": "PLATE HIT", "wheel": "WHEEL HIT", "tusk": "HORN HIT", "part": "PART OFF", "gear": "GEAR", "crash": "WALL", "fall": "IT FELL", "choke": "CHOKED", "block": "BLOCKED", "power": "POWER", "extract": "TORN OUT", "momentum": "LAUNCH"}
var link_t := 9.0; var link_s := ""
func linked(n: int, steps: Array) -> void: if n >= 3: link_t = 0.0; link_s = "  >  ".join(PackedStringArray(steps.slice(-6).map(func(q): return STEP.get(q, str(q).to_upper()))))
func _linked(s: Vector2, u: float) -> void:
	link_t += step_; if link_t > 2.6 or m.menu.screen != "": return
	var a := minf(1, (2.6 - link_t) * 2.5); _text(raj, Vector2(s.x / 2, (232 if m.hint != "" else 124) * u), link_s, 24 * u, Color(1.0, 0.83, 0.36, a))
## THE STOLEN SKY tells its story in three lines (view/heaven.gd)
var tale_s := ""; var tale_t := 99.0; var tale_n := 3.0
func tale(t: String, n := 3.0) -> void: tale_s = t; tale_t = 0.0 if t != "" else 99.0; tale_n = n
func _tale(s: Vector2, u: float) -> void:
	if tale_t > tale_n or tale_s == "": return
	var a := minf(minf(1.0, tale_t * 3.0), (tale_n - tale_t) * 3.0); var z := 62.0 * u; var w := bebas.get_string_size(tale_s, HORIZONTAL_ALIGNMENT_LEFT, -1, int(z)).x; if w > s.x * 0.86: z *= s.x * 0.86 / w; w = s.x * 0.86
	var y := s.y * 0.80; _text(bebas, Vector2(s.x / 2, y), tale_s, z, Color(1.0, 0.95, 0.82, a)); var k := smoothstep(0.0, 0.8, tale_t) * w * 0.5; draw_line(Vector2(s.x / 2 - k, y + 20 * u), Vector2(s.x / 2 + k, y + 20 * u), Color(1.0, 0.78, 0.29, a), 3 * u, true)
## the storm that eats the sky: how near it is
func _storm(s: Vector2, u: float) -> void:
	var k = m.w.sky; if not k.storm.on or m.pl.dead: return
	var g: float = k.gap(m.pl); if on_screen(Vector3(k.storm.x, m.pl.p.y, 0)).x > 8 * u: return
	var hot := smoothstep(30.0, 8.0, g); var c := Vector2(56 * u + inset.x, s.y * 0.42); var n := sin(Time.get_ticks_msec() * (0.006 + 0.012 * hot)) * 6 * u; var P := PackedVector2Array([Vector2(44, -26), Vector2(-18, -26), Vector2(-46, 0), Vector2(-18, 26), Vector2(44, 26)]); for i in P.size(): P[i] = c + P[i] * u + Vector2(n, 0)
	draw_colored_polygon(P, Color("2A1060").lerp(Color("8A1040"), hot)); P.append(P[0]); draw_polyline(P, Color("FF5AA0"), 4 * u, true); _text(raj, c + Vector2(4 * u + n, 9 * u), "%d m" % maxi(0, int(g)), 25 * u, Color.WHITE)
## the first look: two dark bands, nothing else over the picture
func _film(s: Vector2, u: float) -> void:
	var h := 62 * u; for y in [0.0, s.y - h]: draw_rect(Rect2(0, y, s.x, h), Color(0.01, 0.02, 0.03))
	if m.heaven: _tale(s, u)
	elif word_t < 1.5: var a := minf(1, (1.5 - word_t) * 3); _text(bebas, Vector2(s.x / 2, s.y * 0.30), word, 78 * u, Color(word_c.r, word_c.g, word_c.b, a))
	if m.intro <= 0: return
	_text(raj, Vector2(s.x - 150 * u - inset.y, s.y - 22 * u), "TAP TO SKIP" if touch else "ANY KEY: SKIP", 20 * u, Color(1, 1, 1, 0.45))
## a bar comes from the right: where it will sweep, before it is in the picture
func _bar(s: Vector2, u: float) -> void:
	var k: String = m.coming(); if k == "" or m.pl == null: return
	if k == "hand":      # out of the red: the arrow says where to
		var a := on_screen(Vector3(m.pl.p.x, m.pl.p.y + 2.1, 0)); var g := 0.65 + 0.35 * sin(Time.get_ticks_msec() * 0.03)
		for i in 2: var c := a + Vector2(i * 18 * u, 0); draw_polyline(PackedVector2Array([c + Vector2(-9, -17) * u, c + Vector2(9, 0) * u, c + Vector2(-9, 17) * u]), Color(1.0, 0.83, 0.36, g), 6 * u, true)
		return
	var h: float = m.w.j.TOP + (2.4 if k == "high" else 0.7); var y: float = on_screen(Vector3(m.pl.p.x, h, 0)).y; var on := 0.65 + 0.35 * sin(Time.get_ticks_msec() * 0.03); var red := Color(1.0, 0.29, 0.22, on); var x := s.x - 24 * u - inset.y
	for i in 3: var c := Vector2(x - i * 34 * u, y); draw_polyline(PackedVector2Array([c + Vector2(12, -20) * u, c + Vector2(-8, 0) * u, c + Vector2(12, 20) * u]), Color(red.r, red.g, red.b, on * (1.0 - i * 0.28)), 9 * u, true)
	var me := on_screen(Vector3(m.pl.p.x, m.pl.p.y + 2.1, 0)); var d := 1.0 if k == "high" else -1.0; if k == "low": on = 0.28
	if k == "now": me.y -= 6 * u
	for i in 2: var c := me + Vector2(0, -d * i * 18 * u); draw_polyline(PackedVector2Array([c + Vector2(-17, -9 * d) * u, c + Vector2(0, 9 * d) * u, c + Vector2(17, -9 * d) * u]), Color(1.0, 0.83, 0.36, on), 6 * u, true)
## HIS TEN ROPES: seven on the way, three in his hall. The one goal of the game, always in the same place, and an arrow to the next one
var rope_k := 0.0; var rope_i := -1; var sign_k := 0.0; var sign_was := {}
func rope(i: int) -> void: rope_k = 1.0; rope_i = i
const PADS := {"move": "L", "jump": "A", "thread": "R2", "dash": "B", "hit": "X"}
func _goal(s: Vector2, u: float) -> void:
	rope_k = maxf(0.0, rope_k - 0.02); var g = m.guide; if skin == null or m.mode != "play" or m.intro > 0 or m.menu.screen != "" or m.kind == "race" or m.w.stays.list.is_empty() and not m.heaven: return
	if m.heaven: skin.goal(s, u * (1.2 if touch else 1.0)); _storm(s, u)
	elif not m.boss.on: skin.cords(s, u * (1.3 if touch else 1.0))
	if not g.far.is_empty() and not m.pl.dead:
		var q := on_screen(Vector3(g.far.at.x, g.far.at.y, 0)); var by: bool = not g.sign.is_empty() and on_screen(Vector3(g.sign.at.x, g.sign.at.y, 0)).x > s.x - 250 * u      # a sign stands where the arrow would be: what he can do now goes first
		if not by and (q.x > s.x - 24 * u or q.x < 24 * u) and not (m.w.strong and m.w.strong.q): skin.arrow(s, u, 1.0 if q.x > s.x / 2 else -1.0, absf(g.far.m))
	if not g.sign.is_empty(): sign_was = g.sign
	sign_k = move_toward(sign_k, 1.0 if not g.sign.is_empty() else 0.0, 0.14); if sign_k <= 0.01 or sign_was.is_empty(): return
	var at := on_screen(Vector3(sign_was.at.x, sign_was.at.y, 0)); skin.sign(s, u * (1.18 if touch else 1.0), at, sign_was.k, sign_was.say, sign_k, sign_was.get("go", false))
func _say(s: Vector2, u: float, cy: Color) -> void:
	_goal(s, u)
	if word_t < 1.5 and not (word == "IT IS DOWN" and m.hint in ["last", "fall"]): var a := minf(1, (1.5 - word_t) * 3); var z: float = ((66 if m.boss and m.boss.on else 84) + 60 * maxf(0, 0.12 - word_t) / 0.12) * u; _word(s, z, a, u)
	hint_k = 0.0 if last_k > 0.01 else move_toward(hint_k, 1.0 if m.hint != "" else 0.0, 0.06); if m.hint != "": hint = m.hint
	if hint_k > 0.01 and hint != "last" and m.menu.screen == "" and (m.HINT.has(hint) or m.heaven and m.heaven.HINT.has(hint) or m.court and m.court.HINT.has(hint) or hint.begins_with("lost_")):      # what to do stands at the bottom, in front of the steel under the floor; in the fight above it, he is on that floor
		var t: Array = m.hint_of(hint); var big := 1.25 if touch else 1.0; var y := s.y * 0.895 - (10 * u if touch else 0.0) if m.court or not (m.boss and m.boss.on) else 128 * u; var how: String = t[2] if touch else t[3] if m.pad else keyed(t[1]); if m.court and m.boss.on and not skin: _plate(s, y, big, u, t[0], how)
		if skin: skin.hint(s, y, big, u, hint_k, t[0], how)
		else: _text(bebas, Vector2(s.x / 2, y), t[0], 38 * big * u, Color(0.95, 0.92, 0.87, hint_k)); _text(raj, Vector2(s.x / 2, y + 32 * big * u), how, 24 * big * u, Color(cy.r, cy.g, cy.b, hint_k))
	if m.mode == "play" and m.menu.screen == "":
		if touch: _thumbs(u)
		var c := pause_at(); if skin: skin.stud(c, 24 * u, u)
		else: draw_circle(c, 25 * u, Color(0.02, 0.05, 0.08, 0.5))
		for x in [-7.0, 7.0]: draw_line(c + Vector2(x, -10) * u, c + Vector2(x, 10) * u, Color(1, 1, 1, 0.75), 6 * u)
## his face and his collar are white: what stands in front of them needs something dark behind it
func _plate(s: Vector2, y: float, big: float, u: float, a: String, b: String) -> void:
	var w := maxf(bebas.get_string_size(a, HORIZONTAL_ALIGNMENT_LEFT, -1, int(38 * big * u)).x, raj.get_string_size(b, HORIZONTAL_ALIGNMENT_LEFT, -1, int(24 * big * u)).x) / 2 + 20 * u; var c := Color(0.02, 0.04, 0.06, 0.72 * hint_k); var n := Color(c.r, c.g, c.b, 0); var y0 := y - 36 * big * u; var y1 := y + 42 * big * u; var x := s.x / 2; var f := 60 * u
	draw_rect(Rect2(x - w, y0, w * 2, y1 - y0), c); for sx in [-1.0, 1.0]: draw_polygon(PackedVector2Array([Vector2(x + sx * w, y0), Vector2(x + sx * (w + f), y0), Vector2(x + sx * (w + f), y1), Vector2(x + sx * w, y1)]), PackedColorArray([c, n, n, c]))
func keyed(t: String) -> String:
	for k in m.prefs.keys: t = t.replace("%" + k, m.prefs.name_of(k))
	return t
const ME := Color(1.0, 0.50, 0.30); const HE := Color(0.45, 1.0, 0.55)
func on_screen(p: Vector3) -> Vector2: return m.cam.unproject_position(p) * size / Vector2(m.get_viewport().get_visible_rect().size)
func _race(s: Vector2, u: float) -> void:
	var r = m.race; var a: float = r.along(0); var b: float = r.along(1); var first: bool = r.winner == 0 if r.winner >= 0 else a >= b
	if first != was_first: was_first = first; place_k = 1.0
	place_k = maxf(0, place_k - 0.05)
	# the way as a thread: he and I on it
	var w := minf(620 * u, s.x * 0.46); var x := (s.x - w) / 2; var y := 44 * u; var sag := func(k: float) -> Vector2: return Vector2(x + w * k, y + sin(k * PI) * 10 * u)
	var pts := PackedVector2Array(); for i in 25: pts.append(sag.call(i / 24.0)); 
	draw_polyline(pts, Color(0.01, 0.02, 0.03, 0.7), 9 * u, true); draw_polyline(pts, Color(0.75, 0.95, 1.0, 0.55), 3 * u, true); draw_arc(sag.call(1.0), 9 * u, 0, TAU, 20, Color(1, 0.8, 0.45), 4 * u, true)
	var q: Vector2 = sag.call(b); draw_colored_polygon(PackedVector2Array([q + Vector2(0, -13) * u, q + Vector2(12, 0) * u, q + Vector2(0, 13) * u, q + Vector2(-12, 0) * u]), HE); q = sag.call(a); draw_circle(q, 13 * u, Color(0.02, 0.03, 0.05)); draw_circle(q, 10.5 * u, ME)
	# first or second, and what has been won
	if r.t >= 0 and m.mode == "play": _text(bebas, Vector2(34 * u, 74 * u), "1ST" if first else "2ND", (62 + 26 * place_k) * u, Color(1, 0.82, 0.45) if first else Color(0.8, 0.86, 0.92), false); _text(raj, Vector2(36 * u, 104 * u), clock(maxf(0, r.t if r.lanes[0].time < 0 else r.lanes[0].time)), 24 * u, Color(1, 1, 1, 0.8), false)
	if not m.close_k: for k in 2: for i in m.NEED: var c := Vector2(s.x / 2 + (k * 2 - 1) * (w / 2 + (56 + i * 30) * u), y); var on: bool = m.score[k] > i; draw_arc(c, 9 * u, 0, TAU, 20, Color(1, 1, 1, 0.35), 2.5 * u, true); if on: draw_circle(c, 7.5 * u, ME if k == 0 else HE)
	# the other one: his mark over his head, or an arrow at the edge with how far he is
	var o = r.lanes[1].pl; var name_ := "FRIEND" if m.online() else "RIVAL"
	if not o.dead and m.mode == "play":
		var p := on_screen(Vector3(o.p.x, o.p.y + 1.55, 0)); var d: float = o.p.x - m.pl.p.x
		if p.x > 0 and p.x < s.x and p.y > 90 * u and p.y < s.y: _text(raj, p, name_, 20 * u, Color(HE.r, HE.g, HE.b, 0.9)); draw_colored_polygon(PackedVector2Array([p + Vector2(-7, 6) * u, p + Vector2(7, 6) * u, p + Vector2(0, 15) * u]), HE)
		else: var e := 1.0 if d > 0 else -1.0; var c := Vector2(s.x - 44 * u if e > 0 else 44 * u, clampf(p.y, 170 * u, s.y * 0.5)); draw_colored_polygon(PackedVector2Array([c + Vector2(e * 20, 0) * u, c + Vector2(-e * 8, -18) * u, c + Vector2(-e * 8, 18) * u]), HE); _text(raj, c + Vector2(-e * 34, 8) * u, "%d m" % absi(int(d)), 22 * u, HE)
	if m.pl.aim and m.pl.aim.foe and m.mode == "play": var p := on_screen(Vector3(o.p.x, o.p.y, 0)); draw_arc(p, 40 * u, Time.get_ticks_msec() * 0.004, Time.get_ticks_msec() * 0.004 + 5.0, 30, Color(0.55, 0.95, 1.0), 4 * u, true)
	if m.online() and m.room.state == "lost": _text(raj, Vector2(s.x / 2, 118 * u), "THE LINE IS CUT, CALLING AGAIN" + ".".repeat(int(Time.get_ticks_msec() / 400.0) % 4), 26 * u, Color(1, 0.7, 0.4))
	if m.mode == "over": _result(s, u)
func _result(s: Vector2, u: float) -> void:
	var k := clampf(m.win_t * 3, 0, 1); var e := 1 - pow(1 - k, 3); var r = m.race; var won: bool = m.last_win == 0; draw_rect(Rect2(0, s.y * 0.20, s.x, s.y * 0.68), Color(0.01, 0.02, 0.03, 0.72 * k)); var over: bool = m.match_over()
	var t := ("YOU ARE READY" if m.close_k else "YOU WIN THE MATCH" if over else "FIRST!") if won or m.close_k else ("HE WINS THE MATCH" if not m.online() else "YOUR FRIEND WINS") if over else "SECOND"
	if t == "HE WINS THE MATCH": t = "THE RIVAL WINS"
	_text(bebas, Vector2(s.x / 2, s.y * 0.34), t, (92 + 50 * (1 - e)) * u, Color(1, 0.8, 0.4, k) if won or m.close_k else Color(0.85, 0.9, 0.95, k))
	# two threads: how long each took
	var top := 0.0; for q in 2: top = maxf(top, r.lanes[q].time)
	for q in 2:
		var y := s.y * (0.43 + 0.075 * q); var tm: float = r.lanes[q].time; var c: Color = ME if q == 0 else HE; c.a = k; var x0 := s.x * 0.5 - 190 * u; var gone: float = clampf(m.win_t - 0.2, 0, 1); var l: float = 380 * u * (tm / top if tm > 0 and top > 0 else r.along(q)) * (1 - pow(1 - gone, 3))
		_text(raj, Vector2(x0 - 20 * u - 110 * u, y + 9 * u), "YOU" if q == 0 else "FRIEND" if m.online() else "RIVAL", 26 * u, c, false); draw_line(Vector2(x0, y), Vector2(x0 + 380 * u, y), Color(1, 1, 1, 0.12 * k), 8 * u); draw_line(Vector2(x0, y), Vector2(x0 + l, y), c, 8 * u); if tm < 0: draw_line(Vector2(x0 + l, y), Vector2(x0 + l + 14 * u, y + 12 * u), c, 4 * u)
		_text(raj, Vector2(x0 + 400 * u, y + 9 * u), clock(tm) if tm > 0 else "ON THE WAY", 26 * u, Color(1, 1, 1, k), false)
	if not m.close_k: _text(bebas, Vector2(s.x / 2, s.y * 0.68), "%d  :  %d" % m.score, 84 * u, Color(1, 1, 1, k))
	else: _text(raj, Vector2(s.x / 2, s.y * 0.64), "NOW A REAL ONE, OR A FRIEND", 30 * u, Color(0.6, 0.93, 1.0, k))
	if m.online() and not over: _text(raj, Vector2(s.x / 2, s.y * 0.80), "NEXT RACE IN %d" % maxi(1, ceili(4 - m.next_t)), 30 * u, Color(0.6, 0.93, 1.0, k))
	if m.online() and over and m.his and not m.asked: _text(raj, Vector2(s.x / 2, s.y * 0.72), "YOUR FRIEND WANTS ANOTHER ONE", 28 * u, HE)
func _win(s: Vector2, u: float) -> void:
	if m.heaven: _sky_win(s, u); return
	var k := clampf(m.win_t * 2, 0, 1); var d := Color(0.040, 0.022, 0.075, 0.82 * k); var n := Color(d.r, d.g, d.b, 0); var h := s.y * 0.58      # what lies there is the trophy: nothing is written over it
	draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(s.x, 0), Vector2(s.x, h), Vector2(0, h)]), PackedColorArray([d, d, n, n])); _text(bebas, Vector2(s.x / 2, s.y * (0.145 if m.court else 0.20)), "THREADBREAK" if m.court else "THE BEAST IS DOWN", 100 * u, Color(1, 0.8, 0.4, k)); _text(bebas, Vector2(s.x / 2 - 40 * u, s.y * (0.255 if m.court else 0.325)), clock(m.clock), 74 * u, Color(1, 1, 1, k))
	if m.court: _knotted(s, u, k)
	else: _text(raj, Vector2(s.x / 2, s.y * 0.39), ("PRACTICE: NOT COUNTED" if m.eased else "NEW BEST" if m.new_best else "BEST  " + clock(m.best())) + "     FALLS  %d     BEST FLOW  x%d     MOVES  %d OF %d" % [m.pl.deaths, m.chain, m.moves_used(), m.K.NAME.size()], 26 * u, Color(0.6, 0.93, 1.0, k))
	_text(bebas, Vector2(s.x / 2 + 190 * u, s.y * (0.255 if m.court else 0.325)), m.rank(), 92 * u, Color(1, 0.83, 0.36, k))
func _sky_win(s: Vector2, u: float) -> void:
	var k := clampf(m.win_t * 1.4, 0, 1); if k <= 0: return
	var d := Color(0.05, 0.03, 0.22, 0.66 * k); var n := Color(d.r, d.g, d.b, 0); var h := s.y * 0.60; draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(s.x, 0), Vector2(s.x, h), Vector2(0, h)]), PackedColorArray([d, d, n, n])); var L: Array = m.heaven.win_words()
	_text(bebas, Vector2(s.x / 2, s.y * 0.20), L[0], 112 * u, Color(1, 0.86, 0.46, k)); _text(bebas, Vector2(s.x / 2, s.y * 0.315), L[1], 62 * u, Color(1, 1, 1, k))
	var b: float = m.best(); _text(raj, Vector2(s.x / 2, s.y * 0.385), clock(m.clock) + ("     NEW BEST" if m.new_best else "     BEST  " + clock(b) if b > 0 else "") + ("     FALLS  %d" % m.pl.deaths if m.pl.deaths else ""), 32 * u, Color(0.70, 0.95, 1.0, k))
## three knots to earn in one fight: what is there shines, what is not says what it wants
func _knotted(s: Vector2, u: float, k: float) -> void:
	_text(raj, Vector2(s.x / 2, s.y * 0.302), "PRACTICE: NOT COUNTED" if m.eased else ("NEW BEST" if m.new_best else "BEST  " + clock(m.best()) if m.best() > 0 else "") + ("     FALLS  %d" % m.pl.deaths if m.pl.deaths else ""), 25 * u, Color(0.6, 0.93, 1.0, k)); var w := 250 * u; var had: int = int(m.prefs.knots.get(str(m.boss.grade), 0))
	for i in 3:
		var on: bool = m.earned & (1 << i) != 0; var pop := clampf((m.win_t - 0.5 - 0.28 * i) * 4.0, 0, 1); var x := s.x / 2 + (i - 1) * w; var y := s.y * 0.362; var c := Color(1, 0.83, 0.36, k * pop) if on else Color(0.80, 0.85, 0.88, 0.95 * k * pop); var r := (15 + 9 * (1 - pop)) * u
		for q in [[-0.5, 1.0], [0.5, 1.0]]: draw_arc(Vector2(x - w * 0.36 + q[0] * r, y), r * 0.72, 0, TAU, 24, c, 4.5 * u if on else 2.0 * u, true)      # two loops: a knot
		_text(bebas, Vector2(x - w * 0.36 + 30 * u, y + 2 * u), m.court.KNOTS[i][0], 27 * u, c, false); _text(raj, Vector2(x - w * 0.36 + 30 * u, y + 21 * u), m.court.KNOTS[i][1] + ("" if on or not had & (1 << i) else "  (had it)"), 17 * u, Color(c.r, c.g, c.b, c.a * 0.9), false)
## what a button does at this moment, when it is not what it always does (the same four buttons, 4.0)
const SHORT := {"KICK HIM": "KICK", "TAKE HIM ALONG": "TAKE ALONG", "THROW HIM": "THROW"}
func now_does(k: String) -> String:
	var wv = m.pl.wv; if not wv.on() or m.kind == "race": return ""
	var g = m.w.props; if g and g.inside: return "FIRE" if k == "hit" else ""
	var ro = wv.rope; if ro.ball: return {"hit": "THROW", "thread": "THROW"}.get(k, "")
	if k == "hit" and wv.q == null and m.pl.mind.now.say != "": return SHORT.get(m.pl.mind.now.say, m.pl.mind.now.say)      # 16.0: the same decision as the blow and the sign (sim/intent.gd)
	var lane: String = m.pl.air.says(k); if lane != "": return lane
	if k == "thread" and m.pl.prey and m.pl.a == null and m.pl.prey.kind == "shield" and ro.tears(m.pl.prey): return "TEAR OFF"
	if wv.q == null and m.pl.wv.driver(): return {"hit": "DRIVE"}.get(k, "")
	if wv.q: return {"thread": "STRING UP" if ro.ring_for(Vector2(0, 1) if m.pl.stick.y > 0.5 else Vector2.ZERO) != null else "THROW", "hit": "CLASH" if wv._in_front(wv.way) else "SLAM", "dash": "REEL IN", "jump": "TAKE IT" if wv.mate == null and wv.q.kind in ["sword", "drop"] and wv.q.hp <= float(m.w.puppets.life(wv.q.kind)) * wv.W.weak else "TOSS"}[k]
	if k == "hit" and wv.ripe(): return "PULL"
	if k == "thread" and m.pl.prey and m.pl.a == null: return "CATCH"
	return ""
func _thumbs(u: float) -> void:
	var want: String = {"thread": "thread", "again": "thread", "grab": "thread", "zip": "dash", "jump": "jump", "now": "jump", "break": "dash", "boss": "hit", "wall": "hit", "clank": "hit", "counter": "hit", "fall": "hit", "stone": "hit", "horn": "hit", "down": "hit", "trap": "thread", "over": "hit", "part": "hit", "unbound": "hit", "last": "hit", "p_hit": "hit", "p_star": "hit", "p_king": "hit", "p_red": "dash"}.get(m.hint, "")
	if want == "" and m.court: want = m.court.THUMB.get(m.hint, "")
	if not m.guide.sign.is_empty(): want = m.guide.sign.k
	for k in btn:
		if k == "hit" and m.kind == "race": continue
		var b = btn[k]; var on: bool = down.get(k, false); var ready := true; var c := Color(0.62, 0.92, 1.0)
		if k == "thread": ready = m.pl.aim != null or m.pl.a != null
		if k == "dash": ready = m.pl.dash_ok or m.pl.a != null; if m.pl.a: c = Color(1.0, 0.74, 0.25)
		if k == "hit" and m.pl.counter_t > 0: c = Color(1.0, 0.83, 0.36); want = "hit"
		var a := (0.85 if on else 0.5) if ready else 0.2; var pulse := 1.0 + (0.07 * sin(Time.get_ticks_msec() * 0.009) if k == want else 0.0); var r: float = b.r * pulse * (0.94 if on else 1.0)
		if skin: skin.stud(b.c, r, u, a if k != want else 0.95, skin.GOLD if c.b > 0.9 and k != want else c, float(on))
		else: draw_circle(b.c, r, Color(0.02, 0.05, 0.08, 0.38 + 0.3 * float(on))); draw_arc(b.c, r, 0, TAU, 40, Color(c.r, c.g, c.b, a if k != want else 0.95), 4 * u, true)
		var says := now_does(k); if says != "": ready = true; c = Color("FFD35C") if says in ["TAKE IT", "PULL"] else c; a = 0.95; _text(raj, b.c + Vector2(0, r + 24 * u if k != "hit" else -r - 11 * u), says, 23 * u, c)
		if k == want: var z := fmod(Time.get_ticks_msec() * 0.0011, 1.0); draw_arc(b.c, r + (6 + 34 * z) * u, 0, TAU, 44, Color(1.0, 0.83, 0.36, 0.9 * (1.0 - z)), 6 * u, true); draw_arc(b.c, r + 3 * u, 0, TAU, 44, Color(1.0, 0.83, 0.36), 6 * u, true)
		_icon(k, b.c, r * 0.5, Color(1, 1, 1, a + 0.1), u); if k == "hit" and m.pl.wind >= 0: draw_arc(b.c, r + 9 * u, -PI / 2, -PI / 2 + TAU * clampf(m.pl.wind / m.K.FULL, 0, 1), 40, Color("FFD35C"), 7 * u, true)
	if pull_f >= 0:      # which way he pulls, or that nothing will be thrown
		var c := Color(1.0, 0.45, 0.35) if pull_no else Color(0.62, 0.92, 1.0); var at: Vector2 = btn.thread.c; if pull_no: _text(raj, at - Vector2(0, btn.thread.r + 16 * u), "NO THROW", 24 * u, c)
		elif pull.length() > 0.4: var d := Vector2(pull.x, -pull.y).normalized(); draw_line(at + d * btn.thread.r, at + d * (btn.thread.r + 60 * u), c, 7 * u, true)
	if stick_f >= 0: draw_arc(stick_at, 78 * u, 0, TAU, 40, Color(1, 1, 1, 0.22), 3 * u, true); draw_circle(stick_at + Vector2(stick.x, -stick.y) * 78 * u, 32 * u, Color(0.7, 0.93, 1.0, 0.5))
	elif m.guide.sign.get("k", "") == "move":      # nobody has shown him yet where to put his left thumb
		var c0 := Vector2(160 * u + inset.x, size.y - 150 * u); var z0 := fmod(Time.get_ticks_msec() * 0.0009, 1.0); draw_circle(c0, 60 * u, Color(0.10, 0.06, 0.12, 0.6)); draw_arc(c0, 60 * u, 0, TAU, 40, Color(1.0, 0.83, 0.36), 6 * u, true); draw_circle(c0 + Vector2(62 * u * smoothstep(0.1, 0.7, z0), 0), 30 * u, Color(1.0, 0.83, 0.36, 0.9 * (1.0 - smoothstep(0.8, 1.0, z0)))); _icon("move", c0 + Vector2(112 * u, 0), 24 * u, Color(1.0, 0.83, 0.36), u)
	else: draw_arc(Vector2(160 * u + inset.x, size.y - 150 * u), 60 * u, 0, TAU, 40, Color(1, 1, 1, 0.12), 3 * u, true); _text(raj, Vector2(160 * u + inset.x, size.y - 143 * u), "MOVE", 20 * u, Color(1, 1, 1, 0.3))
func _icon(k: String, c: Vector2, r: float, col: Color, u: float) -> void: _icon_on(self, k, c, r, col, u)
static func _icon_on(on: CanvasItem, k: String, c: Vector2, r: float, col: Color, u: float) -> void:
	var w := 5.5 * u
	match k:
		"move": on.draw_line(c + Vector2(-r * 0.75, 0), c + Vector2(r * 0.6, 0), col, w, true); on.draw_polyline(PackedVector2Array([c + Vector2(-r * 0.05, -r * 0.65), c + Vector2(r * 0.65, 0), c + Vector2(-r * 0.05, r * 0.65)]), col, w, true)
		"thread": on.draw_arc(c + Vector2(r * 0.5, -r * 0.62), r * 0.32, 0, TAU, 20, col, w, true); on.draw_polyline(PackedVector2Array([c + Vector2(r * 0.28, -r * 0.36), c + Vector2(-r * 0.1, r * 0.25), c + Vector2(-r * 0.7, r * 0.75)]), col, w, true)
		"jump": on.draw_polyline(PackedVector2Array([c + Vector2(-r * 0.7, r * 0.1), c + Vector2(0, -r * 0.65), c + Vector2(r * 0.7, r * 0.1)]), col, w, true); on.draw_line(c + Vector2(0, -r * 0.55), c + Vector2(0, r * 0.75), col, w, true)
		"dash": for i in 2: var o := Vector2((i - 0.65) * r * 0.75, 0); on.draw_polyline(PackedVector2Array([c + o + Vector2(-r * 0.25, -r * 0.6), c + o + Vector2(r * 0.4, 0), c + o + Vector2(-r * 0.25, r * 0.6)]), col, w, true)
		"hit": on.draw_arc(c + Vector2(-r * 0.5, r * 0.35), r * 1.05, -1.45, 0.35, 20, col, w * 1.5, true); on.draw_line(c + Vector2(-r * 0.55, r * 0.5), c + Vector2(r * 0.15, -r * 0.2), col, w, true)
