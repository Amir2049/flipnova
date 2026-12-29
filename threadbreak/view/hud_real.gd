extends "res://view/hud_plus.gd"
# What is written over the real world (12.0): thin lines, quiet letters, dark glass where the picture is bright. Same places, same meanings as view/hud_plus.gd. No boards, no gold, no paper.
# Never colour alone: a lost life is an empty frame, his life has his name on it, a sign has its button on it.
const HUDW := Color("F2F5FA"); const GLASS := Color(0.02, 0.03, 0.05, 0.55); const HOT := Color("FF3A54"); const COOL := Color("6FEFFF"); const AMB := Color("FFC861")
func setup(hud) -> void: super(hud); edge = 0.10; big = load("res://fonts/barlow-condensed-latin-700-normal.woff2"); small = load("res://fonts/barlow-condensed-latin-500-normal.woff2")
## letters with a soft shadow under them; wide: spread out, as names are
func lab(on: CanvasItem, f: Font, at: Vector2, t: String, s: float, c: Color, center := true, spread := 0.0) -> void:
	var x := at.x - (wide(f, t, s) + spread * s * (t.length() - 1)) * (0.5 if center else 0.0); if spread <= 0.0: on.draw_string_outline(f, Vector2(x, at.y + s * 0.03), t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), int(s * 0.16), Color(0.01, 0.02, 0.03, 0.42 * c.a)); on.draw_string(f, Vector2(x, at.y), t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), c); return
	for ch in t: on.draw_string_outline(f, Vector2(x, at.y + s * 0.03), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), int(s * 0.16), Color(0.01, 0.02, 0.03, 0.42 * c.a)); on.draw_string(f, Vector2(x, at.y), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), c); x += wide(f, ch, s) + spread * s
func slab(r: Rect2, k := 0.0) -> PackedVector2Array: return PackedVector2Array([r.position + Vector2(k, 0), Vector2(r.end.x + k, r.position.y), r.end, Vector2(r.position.x, r.end.y)])
func board(r: Rect2, u: float, k := 1.0) -> void: to.draw_rect(r, Color(GLASS, 0.72 * k)); to.draw_line(r.position, Vector2(r.end.x, r.position.y), Color(HUDW, 0.35 * k), 1.4 * u); to.draw_line(Vector2(r.position.x, r.end.y), r.end, Color(HUDW, 0.12 * k), 1.0 * u)
func plate(on_: CanvasItem, hs: Vector2, u: float, a: float, hero: bool, on: bool) -> void:
	to = on_; var r := Rect2(-hs, hs * 2); to.draw_rect(r, Color(HOT, 0.92 * a) if hero else Color(0.03, 0.04, 0.06, 0.66 * a)); if hero: to.draw_rect(Rect2(r.position, Vector2(r.size.x, r.size.y * 0.5)), Color(1, 1, 1, 0.07 * a))
	if on: to.draw_rect(r.grow(4 * u), Color(HUDW, a), false, 2.4 * u); to.draw_rect(Rect2(r.position, Vector2(6 * u, r.size.y)), Color(HUDW, a))
	elif not hero: to.draw_rect(r, Color(HUDW, 0.22 * a), false, 1.3 * u)
	to = h
func strip(on_: CanvasItem, r: Rect2, u: float, on: bool) -> void:
	to = on_; to.draw_rect(r, Color(0.16, 0.19, 0.25, 0.85) if on else Color(0.05, 0.06, 0.09, 0.6)); if on: to.draw_rect(Rect2(r.position, Vector2(4 * u, r.size.y)), HUDW)
	to = h
func spool(c: Vector2, u: float, on: bool, k := 1.0) -> void:
	var r := Rect2(c - Vector2(14, 8) * u * k, Vector2(28, 16) * u * k); var P := slab(r, 6 * u); to.draw_colored_polygon(slab(r.grow(2 * u), 6 * u), Color(GLASS, 0.5)); if on: to.draw_colored_polygon(P, HUDW)
	else: P.append(P[0]); to.draw_polyline(P, Color(HUDW, 0.38), 1.5 * u, true)
func _mine(u: float) -> void:
	var m = h.m; var low: bool = m.pl.hearts == 1 and m.pl.most > 1; for i in m.pl.most: var on: bool = i < m.pl.hearts; var jolt: float = 5.0 * h.hurt * sin(Time.get_ticks_msec() * 0.06) if i == m.pl.hearts else 0.0; spool(Vector2((44 + i * 37) * u + h.inset.x + jolt * u, 44 * u), u, on, 1.0 + (0.12 * sin(Time.get_ticks_msec() * 0.008) if low and on else 0.0))
func _saved(u: float, k: float, hot: float) -> void:
	var a := Vector2(29 * u + h.inset.x, 62 * u); var w: float = (h.m.pl.most * 37 - 6) * u; to.draw_line(a, a + Vector2(w, 0), Color(GLASS, 0.7), 5 * u); if k <= 0.01: return
	to.draw_line(a, a + Vector2(w * k, 0), COOL.lerp(Color.WHITE, hot * 0.7), (3.4 + 1.6 * hot) * u); to.draw_line(a + Vector2(w * 0.5, -4 * u), a + Vector2(w * 0.5, 4 * u), HUDW, 1.6 * u)
func ticket(u: float, x: float) -> void:
	var m = h.m; var n: int = m.pl.flow; if n <= 0: return
	var k: float = h.air_k; var nm: String = m.K.NAME.get(h.named, "") + ("  WORN" if m.pl.dull >= 2 else "") if h.named_t < 1.6 else ""; var s := (50 + mini(n, 8) * 1.5 + 14 * k) * u; var y := (124 if m.pl.feats.is_empty() and m.pl.free_t <= 0 else 138) * u
	lab(to, big, Vector2(28 * u + x, y), "%d" % n, s, AMB if n >= 5 else HUDW, false); lab(to, small, Vector2(34 * u + x + wide(big, "%d" % n, s), y), "HITS" if n > 1 else "HIT", 21 * u, Color(HUDW, 0.75), false, 0.06); if nm != "": lab(to, small, Vector2(29 * u + x, y + 24 * u), nm, 21 * u, COOL, false, 0.04)
func _hint(s: Vector2, y: float, bigger: float, u: float, k: float, a: String, b: String) -> void:
	var s1 := 36 * bigger * u; var s2 := 24 * bigger * u; var w := maxf(wide(big, a, s1) * 1.1, wide(small, b, s2)) / 2 + 30 * u; var x := s.x / 2; if h.touch: x = maxf(minf(x, h.btn.jump.c.x - h.btn.jump.r - w - 30 * u), w + 30 * u)
	var r := Rect2(x - w, y - 37 * bigger * u, w * 2, (80 if b != "" else 50) * bigger * u); var n := Color(0.02, 0.03, 0.05, 0.0); var c := Color(0.02, 0.03, 0.05, 0.72 * k); to.draw_rect(r, c); for d in [-1.0, 1.0]: var e: float = x + d * w; to.draw_polygon(PackedVector2Array([Vector2(e, r.position.y), Vector2(e + d * 70 * u, r.position.y), Vector2(e + d * 70 * u, r.end.y), Vector2(e, r.end.y)]), PackedColorArray([c, n, n, c]))
	lab(to, big, Vector2(x, y - 2 * bigger * u), a, s1, Color(HUDW, k), true, 0.04); if b != "": lab(to, small, Vector2(x, y + 28 * bigger * u), b, s2, Color(COOL, k))
func word(at: Vector2, t: String, s: float, c: Color, u: float) -> void: lab(to, big, at, t, s, c, true, 0.10); var w := wide(big, t, s) * 0.5 + 0.05 * s * t.length() + 18 * u; for d in [-1.0, 1.0]: to.draw_line(at + Vector2(d * w, -s * 0.35), at + Vector2(d * (w + 90 * u), -s * 0.35), Color(c, 0.7 * c.a), 1.6 * u, true)
func number(p: Vector2, t: String, s: float, c: Color, k: float, hard: bool, _u: float) -> void: lab(to, big, p, t, s * (1.35 if hard else 0.9) * (1.0 + 0.5 * maxf(0.0, 1.0 - k * 9.0)), Color(AMB, c.a) if hard else Color(HUDW, c.a))
func time(s: Vector2, u: float, t: String) -> void: lab(h, small, Vector2(s.x - 176 * u - h.inset.y, 57 * u), t, 27 * u, Color(HUDW, 0.85), false)
func _stud(c: Vector2, r: float, u: float, a := 1.0, col := GOLD, lit := 0.0) -> void:
	var q := HUDW if col == GOLD else col; to.draw_circle(c, r, Color(0.02, 0.03, 0.05, 0.34 + 0.12 * a)); if lit > 0.0: to.draw_circle(c, r, Color(q, 0.30 * lit))
	to.draw_arc(c, r, 0, TAU, 48, Color(q, 0.35 + 0.6 * a), 2.4 * u, true)
## a line of the story: at the bottom, wide and quiet, and it comes out of the dark
func story(s: Vector2, u: float, t: String, a: float, _t: float) -> void:
	var z := 40.0 * u; var w := (wide(big, t, z) + 0.14 * z * t.length()); if w > s.x * 0.86: z *= s.x * 0.86 / w
	lab(h, big, Vector2(s.x / 2, s.y * 0.815), t, z, Color(HUDW, a), true, 0.14)
# ------------------------------------------------------------------ him, and the way to him
func duel(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; if k.way.on and not k.way.shade: _road(s, u, k); return
	put(_duel, [s, u], [k.at, k.knot >= 100.0, k.deep.k, k.way.on]); var w := 520.0 * u; var x0 := s.x / 2 - w / 2; var y := 47 * u; var t := Time.get_ticks_msec() * 0.001; var v: float = clampf(k.him.hp / maxf(1.0, k.him.HP), 0, 1); if k.at == 4: v = 1.0 - k.sewn / k.M.need
	if his_at != k.at: his_at = k.at; his_ = v
	his_ = maxf(v, move_toward(his_, v, 0.006)); var mid := x0 + w * (1.0 - v); if k.at == 4: h.draw_line(Vector2(x0, y), Vector2(mid, y), COOL, 6 * u); for i in int((mid - x0) / (15 * u)): var x := x0 + (i + 0.5) * 15 * u; h.draw_line(Vector2(x - 4 * u, y + 6 * u), Vector2(x + 4 * u, y - 6 * u), HUDW, 1.8 * u, true)
	h.draw_line(Vector2(x0 + w * (1.0 - his_), y), Vector2(x0 + w, y), Color(HUDW, 0.9), 6 * u); h.draw_line(Vector2(mid, y), Vector2(x0 + w, y), HOT, 6 * u); if v > 0.01: h.draw_line(Vector2(mid, y - 7 * u), Vector2(mid, y + 7 * u), HUDW, 2.4 * u)
	if k.at == 3: for i in [1, 2]: h.draw_line(Vector2(x0 + w * i / 3.0, y - 6 * u), Vector2(x0 + w * i / 3.0, y + 6 * u), Color(0.02, 0.03, 0.05), 4 * u)
	if k.at < 3:
		var g: float = 1.0 if k.him.st in ["broken", "rain"] else k.pos / 100.0; pos_ = lerpf(pos_, g, 0.22); var y2 := 57 * u; var hot: bool = g > 0.75; h.draw_line(Vector2(x0, y2), Vector2(x0 + w, y2), Color(GLASS, 0.5), 4 * u); if pos_ > 0.01: h.draw_line(Vector2(s.x / 2 - w / 2 * pos_, y2), Vector2(s.x / 2 + w / 2 * pos_, y2), AMB.lerp(Color.WHITE, 0.5 + 0.5 * sin(t * 16.0)) if hot else AMB, (4 if not hot else 6) * u)
		var kx := s.x / 2 - 70 * u; var ky := 81 * u; var f: float = k.knot / 100.0; var full: bool = f >= 1.0; h.draw_line(Vector2(kx, ky), Vector2(kx + 180 * u, ky), Color(GLASS, 0.6), 5 * u); if f > 0.01: h.draw_line(Vector2(kx, ky), Vector2(kx + 180 * u * f, ky), Color(COOL, 0.75 + 0.25 * sin(t * 12.0)) if full else COOL, (3.4 if not full else 5.0) * u)
	if k.chain > 1: _chain(s, u, k)
func _duel(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; var w := 520.0 * u; var x0 := s.x / 2 - w / 2; to.draw_line(Vector2(x0 - 2 * u, 47 * u), Vector2(x0 + w + 2 * u, 47 * u), Color(0.02, 0.03, 0.05, 0.6), 10 * u)
	if k.at < 3: lab(to, small, Vector2(s.x / 2, 34 * u), "HIS SHADOW" if k.way.on else "SEVER", 23 * u, HUDW, true, 0.30); lab(to, small, Vector2(s.x / 2 - 112 * u, 88 * u), "KNOT", 20 * u, COOL, true, 0.08)
	elif k.at == 3: lab(to, small, Vector2(s.x / 2, 34 * u), "HIS EYES", 23 * u, HUDW, true, 0.30)
	else: lab(to, small, Vector2(x0 - 44 * u, 54 * u), "SEWN", 23 * u, COOL, true, 0.08); lab(to, small, Vector2(x0 + w + 36 * u, 54 * u), "CUT", 23 * u, HOT, true, 0.08)
## the way: one thin line with him at the end of it
func _road(s: Vector2, u: float, k) -> void:
	var W = k.way; var a: float = W.CHECKS[0][0]; var b := -26.0; var x: float = h.m.pl.p.x; var f := clampf((x - a) / (b - a), 0, 1); var w := 300.0 * u; var x0 := s.x / 2 - w / 2; var y := 42 * u; put(_road_, [s, u], [0]); h.draw_line(Vector2(x0, y), Vector2(x0 + w * f, y), COOL, 2.6 * u); h.draw_circle(Vector2(x0 + w * f, y), 5 * u, COOL)
	lab(h, small, Vector2(x0 + w + 78 * u, y + 7 * u), "SEVER  %d m" % maxi(1, int(-x)), 21 * u, Color(HUDW, 0.85), true, 0.03); if k.chain > 1: _chain(s, u, k)
func _road_(s: Vector2, u: float) -> void:
	var C: Array = h.m.w.sky.way.CHECKS; var w := 300.0 * u; var x0 := s.x / 2 - w / 2; var y := 42 * u; to.draw_line(Vector2(x0, y), Vector2(x0 + w, y), Color(0.02, 0.03, 0.05, 0.6), 6 * u); to.draw_line(Vector2(x0, y), Vector2(x0 + w, y), Color(HUDW, 0.4), 1.6 * u); for q in C.slice(1): var x := x0 + w * clampf((q[0] - C[0][0]) / (-26.0 - C[0][0]), 0, 1); to.draw_line(Vector2(x, y - 4 * u), Vector2(x, y + 4 * u), Color(HUDW, 0.7), 1.6 * u)
	var c := Vector2(x0 + w + 8 * u, y); to.draw_colored_polygon(PackedVector2Array([c + Vector2(-7, -9) * u, c + Vector2(7, -9) * u, c + Vector2(5, 5) * u, c + Vector2(0, 11) * u, c + Vector2(-5, 5) * u]), HUDW); to.draw_line(c + Vector2(1, -9) * u, c + Vector2(-1, 10) * u, HOT, 1.8 * u)
func _chain(s: Vector2, u: float, k) -> void:
	var W = h.m.heaven; var pop := exp(-W.chain_pop * 11.0); var gold: bool = W.last_gold < 0.7; var c := Vector2(s.x - 92 * u - h.inset.y, 150 * u); var z := (60.0 + 22.0 * pop + minf(k.chain, 40) * 0.4) * u; var col := AMB if gold else HUDW; lab(h, big, c, "%d" % k.chain, z, col); var left := clampf(1.0 - k.chain_t / k.M.chain, 0, 1); h.draw_line(c + Vector2(-46, 14) * u, c + Vector2(46, 14) * u, Color(GLASS, 0.6), 4 * u); h.draw_line(c + Vector2(-46, 14) * u, c + Vector2(-46 + 92 * left, 14) * u, HOT if left < 0.3 else col, 2.6 * u)
	lab(h, small, c + Vector2(0, 38) * u, "PERFECT" if gold else "CHAIN", 20 * u, Color(col, 0.85), true, 0.12)
## the sign on the thing itself: the button, a word, a thin line down to it
func sign(s: Vector2, u: float, at: Vector2, k: String, say: String, a: float, go: bool) -> void:
	u *= (1.18 if go else 1.0) * (0.6 + 0.4 * a); var fs := 32 * u; var w := wide(big, say, fs) * 1.08; var r := 24 * u; var half := (w + (r * 2 + 12 * u if k != "" else 0.0)) / 2 + 14 * u; var c := at - Vector2(0, 46 * u); var m = h.m
	c.x = clampf(c.x, half + 14 * u, s.x - half - 14 * u); c.y = clampf(c.y, 128 * u, s.y - 150 * u); if h.touch and c.x + half > h.btn.hit.c.x - h.btn.hit.r - 20 * u and c.y > h.btn.dash.c.y - h.btn.dash.r - 50 * u: c.y = h.btn.dash.c.y - h.btn.dash.r - 50 * u
	var col := HUDW if not go else Color("8DF58A"); var tail := (at - c).limit_length(70 * u); h.draw_line(c + Vector2(0, 28 * u), c + Vector2(tail.x * 0.5, maxf(42 * u, tail.y)), Color(col, 0.8 * a), 1.8 * u, true); h.draw_rect(Rect2(c - Vector2(half, 28 * u), Vector2(half * 2, 56 * u)), Color(0.02, 0.03, 0.05, 0.74 * a)); h.draw_line(c + Vector2(-half, 28 * u), c + Vector2(half, 28 * u), Color(col, a), 2.4 * u)
	if k == "": lab(h, big, c + Vector2(0, fs * 0.34), say, fs, Color(HUDW, a)); return
	var b := c + Vector2(-half + r + 9 * u, 0); h.draw_circle(b, r * 0.86, Color(col, a)); if h.touch: h._icon(k, b, r * 0.5, Color(0.03, 0.04, 0.06, a), u * 0.6)
	else: var t: String = h.PADS[k] if m.pad else "D" if k == "move" else m.prefs.name_of(k); var z := 29 * u; z *= minf(1.0, r * 1.45 / wide(big, t, z)); ink(big, b + Vector2(0, z * 0.34), t, z, Color(0.03, 0.04, 0.06, a))
	lab(h, big, c + Vector2(r + 3 * u, fs * 0.34), say, fs, Color(HUDW if not go else Color("D6FFD2"), a))
func arrow(s: Vector2, u: float, side: float, far: float) -> void:
	var c := Vector2(s.x - (62 * u + h.inset.y) if side > 0 else 62 * u + h.inset.x, s.y * 0.36) + Vector2(sin(Time.get_ticks_msec() * 0.006) * 5 * u * side, 0); h.draw_polyline(PackedVector2Array([c + Vector2(-8 * side, -14) * u, c + Vector2(8 * side, 0) * u, c + Vector2(-8 * side, 14) * u]), HUDW, 3.4 * u, true); lab(h, small, c + Vector2(-34 * side, 8) * u, "%d m" % maxi(1, int(far)), 22 * u, HUDW)
