extends RefCounted
# PAINT+: what is written over the picture, as a small theatre would do it. His lives are spools of thread, his chain is a paper ticket, the king's ropes hang under a velvet pelmet, what to do stands on a paper band.
# Same places, same moments, same meanings as view/hud.gd; only how it is drawn. Never colour alone: a lost spool is empty, a cut rope hangs in two ends.
const GOLD := Color("EBB04A"); const PALE := Color("FFE3A0"); const RED := Color("B3202A"); const DEEP := Color("6E1420"); const PAPER := Color("FFE9BE"); const INK := Color("2A1C26"); const PLUM := Color("33202E"); const TEAL := Color("0E5559"); const WOOD := Color("8A5B38"); const CYAN := Color("64F5FF")
var h; var to: CanvasItem; var big: Font; var small: Font; var tex: Texture2D
# Drawn again only when something on it changed: everything that stands still for a while (boards, ropes, paper, buttons) is one picture of its own. A hundred and fifty drawings a frame were a seventh of the frame on a small device.
class Sheet extends Control:
	var skin
	func _draw() -> void: skin.paint(self)
var room := SubViewport.new(); var sheet := Sheet.new(); var show := TextureRect.new(); var jobs := []; var key := []; var last := -1; var wet := 0
func put(what: Callable, args: Array, sig := []) -> void: jobs.append([what, args]); key.append([what.get_method(), args, sig])
var kept := []
func paint(on: CanvasItem) -> void:
	to = on; for q in kept: q[0].callv(q[1])
	to = h
func begin() -> void: jobs = []; key = []
func finish() -> void:
	var k: float = maxf(0.25, h.get_viewport().get_screen_transform().get_scale().x); var px := Vector2i((h.size * k).round()); key.append(px); var now := hash(key); kept = jobs
	if now != last: last = now; wet = 3; if room.size != px: room.size = px
	sheet.scale = Vector2.ONE * k; sheet.size = h.size; show.size = h.size
	if wet > 0: wet -= 1; sheet.queue_redraw()      # a picture is drawn one frame after it was asked for: once is too few
	room.render_target_update_mode = SubViewport.UPDATE_ALWAYS if wet > 0 else SubViewport.UPDATE_DISABLED
func gone() -> void: room.queue_free(); show.queue_free()
func setup(hud) -> void:
	h = hud; to = hud; sheet.skin = self; room.transparent_bg = true; room.disable_3d = true; room.gui_disable_input = true; room.render_target_update_mode = SubViewport.UPDATE_DISABLED; room.add_child(sheet); hud.add_child(room); show.texture = room.get_texture(); show.show_behind_parent = true; show.mouse_filter = Control.MOUSE_FILTER_IGNORE; show.stretch_mode = TextureRect.STRETCH_SCALE; show.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; var pm := CanvasItemMaterial.new(); pm.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA; show.material = pm; hud.add_child(show)
	big = load("res://fonts/sancreek-latin-400-normal.woff2"); small = load("res://fonts/londrina-solid-latin-400-normal.woff2"); tex = load("res://models/brush_ui.webp")
## a flat piece of something painted: paper, cloth or wood
func piece(P: PackedVector2Array, c: Color, edge := Color(0, 0, 0, 0), w := 1.5) -> void:
	var lo := P[0]; var hi := P[0]; for p in P: lo = lo.min(p); hi = hi.max(p)
	var U := PackedVector2Array(); var off := Vector2(fposmod(lo.y * 0.0031, 0.5), fposmod(lo.x * 0.0047, 0.5)); for p in P: U.append((off + (p - lo) / Vector2(900, 330)).clamp(Vector2.ZERO, Vector2.ONE))      # the same brush as in the world, laid on once: the strokes do not stretch with the board
	to.draw_polygon(P, PackedColorArray([Color(c.r * 1.22, c.g * 1.22, c.b * 1.22, c.a)]), U, tex); var Q := P.duplicate(); Q.append(P[0]); if edge.a > 0: to.draw_polyline(Q, edge, w, true)
## wood with a gold line, its corners cut in
func board(r: Rect2, u: float, k := 1.0) -> void:
	for q in [[0.0, Color(0.05, 0.03, 0.05, 0.55 * k), Vector2(0, 3 * u)], [0.0, Color(PLUM, 0.94 * k), Vector2.ZERO]]: piece(_cut(r, 9 * u, q[2]), q[1])
	var o := _cut(r.grow(-1 * u), 9 * u, Vector2.ZERO); o.append(o[0]); to.draw_polyline(o, Color(GOLD, k), 2.2 * u, true); var i := _cut(r.grow(-5 * u), 8 * u, Vector2.ZERO); i.append(i[0]); to.draw_polyline(i, Color(GOLD, 0.35 * k), 1.0 * u, true)
func _cut(r: Rect2, c: float, by: Vector2) -> PackedVector2Array:
	var o := PackedVector2Array(); for q in [[r.position, 0.0], [Vector2(r.end.x, r.position.y), PI / 2], [r.end, PI], [Vector2(r.position.x, r.end.y), PI * 1.5]]: for i in 4: var a: float = q[1] + PI / 2 - i / 3.0 * PI / 2; o.append(q[0] + by + Vector2(cos(a), sin(a)) * c)
	return o
## a board of the menu: velvet for what most people want, wood for the rest, a lit edge where the finger or the arrow is
func plate(on_: CanvasItem, hs: Vector2, u: float, a: float, hero: bool, on: bool) -> void:
	to = on_; var r := Rect2(-hs, hs * 2); piece(_cut(r, 11 * u, Vector2(0, 5 * u)), Color(0.05, 0.03, 0.05, 0.5 * a)); var c := RED if hero else Color("4A2E3C"); piece(_cut(r, 11 * u, Vector2.ZERO), Color(c.lightened(0.10) if on else c, a))
	for q in [[1.0, 10.0, 2.6, 1.0], [6.0, 9.0, 1.1, 0.45]]: var o := _cut(r.grow(-q[0] * u), q[1] * u, Vector2.ZERO); o.append(o[0]); to.draw_polyline(o, Color(CYAN if on and q[0] < 2 else GOLD, q[3] * a), q[2] * u, true)
	if hs.x > 60 * u: for sx in [-1.0, 1.0]: var p := Vector2(sx * (hs.x - 17 * u), 0); to.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -7) * u, p + Vector2(5, 0) * u, p + Vector2(0, 7) * u, p + Vector2(-5, 0) * u]), Color(GOLD, a))
	to = h
## a sheet of painted wood behind a list; a small one for a line of it
func panel(on_: CanvasItem, r: Rect2, u: float) -> void: to = on_; board(r, u, 0.97); to = h
func strip(on_: CanvasItem, r: Rect2, u: float, on: bool) -> void:
	to = on_; piece(_cut(r, 7 * u, Vector2.ZERO), Color("4A2E3C") if on else Color("33202E")); var o := _cut(r.grow(-1 * u), 7 * u, Vector2.ZERO); o.append(o[0]); to.draw_polyline(o, Color(CYAN, 0.9) if on else Color(GOLD, 0.45), 1.3 * u, true); to = h
## words on paper need no edge, only ink
func ink(f: Font, at: Vector2, t: String, s: float, c: Color, center := true) -> void: var w := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s)).x; to.draw_string(f, at - Vector2(w / 2 if center else 0.0, 0), t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s), c)
func wide(f: Font, t: String, s: float) -> float: return f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s)).x
func spool(c: Vector2, u: float, on: bool, k := 1.0) -> void:
	var w := 11.0 * u * k; var t := 13.0 * u * k; to.draw_rect(Rect2(c.x - w * 0.42, c.y - t, w * 0.84, t * 2), WOOD if on else Color("5A4038"))
	if on:
		piece(PackedVector2Array([c + Vector2(-w * 0.86, -t * 0.62), c + Vector2(w * 0.86, -t * 0.62), c + Vector2(w, 0), c + Vector2(w * 0.86, t * 0.62), c + Vector2(-w * 0.86, t * 0.62), c + Vector2(-w, 0)]), Color("E0333A")); for i in 4: var y := c.y + (-0.45 + i * 0.3) * t; to.draw_line(Vector2(c.x - w * 0.9, y + 1.6 * u), Vector2(c.x + w * 0.9, y - 1.6 * u), Color("8E1824"), 1.5 * u, true)
		to.draw_line(c + Vector2(-w * 0.45, -t * 0.5), c + Vector2(-w * 0.5, t * 0.4), Color(1, 0.75, 0.65, 0.8), 2 * u, true)
	for s in [-1.0, 1.0]: to.draw_rect(Rect2(c.x - w * 1.05, c.y + s * t * 0.82 - 2.6 * u, w * 2.1, 5.2 * u), GOLD if on else Color("7A5F48")); to.draw_line(Vector2(c.x - w, c.y + s * t * 0.82 - 1.6 * u), Vector2(c.x + w, c.y + s * t * 0.82 - 1.6 * u), PALE if on else Color("957A60"), 1.2 * u)
## his own corner: lives, what he saved, the chain
func mine(u: float) -> void:
	var m = h.m; var pl = m.pl; var low: bool = pl.hearts == 1 and pl.most > 1; put(_mine, [u], [h.inset, pl.most, pl.hearts, m.boss.on, roundi((1.0 - clampf(pl.trap_cd / m.K.TRAP_REST, 0, 1)) * 24) if m.boss.on else 0, Time.get_ticks_msec() / (40 if h.hurt > 0 else 110) if h.hurt > 0 or low else 0]); var n: int = pl.flow; if n > 0: put(ticket, [u, h.inset.x], [n, snappedf(h.air_k, 0.12), h.named if h.named_t < 1.6 else "", pl.dull >= 2, pl.feats.is_empty() and pl.free_t <= 0])
func saved(u: float, k: float, hot: float) -> void: put(_saved, [u, snappedf(k, 0.02), snappedf(hot, 0.2)])
func ropes(s: Vector2, u: float) -> void:
	var b = h.m.boss; if not (b.on or b.st == "die" and b.t < 1.5): h.rope_was = [1.0, 1.0, 1.0]; return
	var sig := []; var any := false; for i in 3:
		var l = b.limbs[i]; var k: float = l.hp / l.HP; h.rope_was[i] = move_toward(h.rope_was[i], k, 0.008) if h.rope_was[i] > k else k; var hot: bool = b.on and b.open() and not l.cut and (b.cur == l or l.limp); any = any or hot; sig.append([roundi(k * 120), roundi(h.rope_was[i] * 120), l.cut, hot])
	put(_ropes, [s, u], [sig, b.phase, Time.get_ticks_msec() / 80 if any or b.st == "stagger" or b.stg > b.N.full * 0.8 else 0, roundi(b.stg / b.N.full * 60), b.st == "stagger", b.tough <= 0])
func hint(s: Vector2, y: float, bigger: float, u: float, k: float, a: String, b: String) -> void: put(_hint, [s, y, bigger, u, snappedf(k, 0.06), a, b])
func stud(c: Vector2, r: float, u: float, a := 1.0, col := GOLD, lit := 0.0) -> void: put(_stud, [c, roundf(r), u, snappedf(a, 0.05), col, lit])
func time(s: Vector2, u: float, t: String) -> void: put(_time, [s, u], [h.inset]); h.draw_string(small, Vector2(s.x - 193 * u - h.inset.y, 56 * u), t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(25 * u), PALE)
func _mine(u: float) -> void:
	var m = h.m; var x: float = h.inset.x; var n: int = m.pl.most; var low: bool = m.pl.hearts == 1 and n > 1; board(Rect2(16 * u + x, 20 * u, (n * 40 + 16) * u + (40 * u if m.boss.on else 0.0), 62 * u), u)
	for i in n: var on: bool = i < m.pl.hearts; var jolt: float = 5.0 * h.hurt * sin(Time.get_ticks_msec() * 0.06) if i == m.pl.hearts else 0.0; spool(Vector2((44 + i * 40) * u + x + jolt * u, 44 * u), u, on, 1.0 + (0.10 * sin(Time.get_ticks_msec() * 0.008) if low and on else 0.0))
	if m.boss.on: var k: float = 1.0 - clampf(m.pl.trap_cd / m.K.TRAP_REST, 0, 1); var c := Vector2((46 + n * 40) * u + x, 44 * u); to.draw_circle(c, 14 * u, Color("1C141C")); to.draw_arc(c, 13 * u, -PI / 2, -PI / 2 + TAU * k, 24, CYAN if k >= 1 else Color("7C8A8C"), 3 * u, true); to.draw_line(c + Vector2(-8, 3) * u, c + Vector2(8, 3) * u, CYAN if k >= 1 else Color("7C8A8C"), 2.4 * u, true); for s in [-1.0, 1.0]: to.draw_line(c + Vector2(8 * s, 3) * u, c + Vector2(8 * s, -5) * u, CYAN if k >= 1 else Color("7C8A8C"), 2.4 * u, true)
func ticket(u: float, x: float) -> void:
	var m = h.m; var n: int = m.pl.flow; if n <= 0: return
	var t := "x%d" % n; var s: float = (44 + mini(n, 8) * 1.6) * u; var nm: String = m.K.NAME.get(h.named, "") + ("  WORN" if m.pl.dull >= 2 else "") if h.named_t < 1.6 else ""; var s2 := 19 * u; var w := maxf(wide(big, t, s), wide(small, nm, s2)) + 34 * u; var hh: float = (58 if nm == "" else 82) * u; var k: float = h.air_k
	to.draw_set_transform(Vector2(24 * u + x, (108 if m.pl.feats.is_empty() and m.pl.free_t <= 0 else 122) * u), -0.055 + 0.03 * k, Vector2.ONE * (1.0 + 0.22 * k)); var P := PackedVector2Array(); var r := 6.0 * u; var ns := int(hh / (r * 2.0)); for i in ns: P.append(Vector2(r * 0.8, i * r * 2)); P.append(Vector2(0, i * r * 2 + r))
	P.append(Vector2(r * 0.8, hh)); for i in ns: P.append(Vector2(w - r * 0.8, hh - i * r * 2)); P.append(Vector2(w, hh - i * r * 2 - r))
	P.append(Vector2(w - r * 0.8, 0)); var sh := P.duplicate(); for i in sh.size(): sh[i] += Vector2(3, 5) * u
	to.draw_colored_polygon(sh, Color(0.05, 0.03, 0.06, 0.45)); piece(P, PAPER.lerp(Color("FFD877"), 0.55 if n >= 8 else 0.0), Color(INK, 0.55), 1.2 * u); to.draw_rect(Rect2(r * 2.0, 5 * u, w - r * 4.0, hh - 10 * u), Color(RED, 0.75), false, 1.6 * u)
	ink(big, Vector2(w / 2, 46 * u), t, s, RED if n >= 3 else INK); if nm != "": to.draw_line(Vector2(r * 3, 54 * u), Vector2(w - r * 3, 54 * u), Color(INK, 0.4), 1.2 * u); ink(small, Vector2(w / 2, 72 * u), nm, s2, INK)
	to.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
func _saved(u: float, k: float, hot: float) -> void:
	var a := Vector2(30 * u + h.inset.x, 70 * u); var w: float = (h.m.pl.most * 40 - 12) * u; to.draw_line(a, a + Vector2(w, 0), Color("170E15"), 9 * u); if k <= 0.01: return
	var c := (GOLD if k >= 0.5 else PAPER).lerp(Color.WHITE, hot * 0.6); to.draw_line(a, a + Vector2(w * k, 0), c, (5 + 2 * hot) * u); to.draw_line(a - Vector2(0, 1.4 * u), a + Vector2(w * k, -1.4 * u), Color(1, 1, 1, 0.45), 1.2 * u); for q in [h.m.K.DASH_COST / 100.0, 0.5]: to.draw_line(a + Vector2(w * q, -5 * u), a + Vector2(w * q, 5 * u), GOLD, 1.8 * u)
## the pelmet at the very top: velvet in bows, a gold fringe. It takes only what the old plate took
func pelmet(x0: float, x1: float, y: float, u: float) -> void:
	var n := 6; var w := (x1 - x0) / n; var P := PackedVector2Array([Vector2(x0, 0)]); var E := PackedVector2Array(); for i in n: for j in 9: var q := j / 8.0; E.append(Vector2(x0 + (i + q) * w, y + sin(q * PI) * 9 * u))
	P.append(Vector2(x1, 0)); for i in range(E.size() - 1, -1, -1): P.append(E[i])
	piece(P, RED); for i in range(1, n * 3): var fx := x0 + i * w / 3.0; to.draw_line(Vector2(fx, 0), Vector2(fx + (1.5 if i % 2 else -1.5) * u, y), Color(DEEP, 0.55), 3.5 * u, true)
	to.draw_polyline(E, GOLD, 3 * u, true); for i in range(0, E.size(), 2): to.draw_line(E[i], E[i] + Vector2(0, 6 * u), PALE if i % 4 else GOLD, 1.8 * u)
	for i in n + 1: var c := Vector2(x0 + i * w, y); to.draw_circle(c, 4.2 * u, GOLD); to.draw_circle(c + Vector2(-1, -1) * u, 1.6 * u, PALE)
func _ropes(s: Vector2, u: float) -> void:
	var m = h.m; var b = m.boss
	var w := minf(178 * u, s.x * 0.155); var y := 52 * u; var gap := 26 * u; var all := w * 3 + gap * 2; pelmet(s.x / 2 - all / 2 - 26 * u, s.x / 2 + all / 2 + 26 * u, 17 * u, u); var tick := Time.get_ticks_msec()
	for q in 3:
		var i: int = [0, 2, 1][q]; var l = b.limbs[i]; var k: float = l.hp / l.HP; var cx := s.x / 2 + (q - 1) * (w + gap); var x := cx - w / 2; var live: bool = not l.cut and (i < 2 or b.phase >= 2); var hot: bool = live and b.on and b.open() and (b.cur == l or l.limp)
		board(Rect2(x - 12 * u, y - 13 * u, w + 24 * u, 26 * u), u); for sx in [0.0, 1.0]: to.draw_circle(Vector2(x + w * sx, y), 6 * u, GOLD if live else Color("7A5F48")); to.draw_circle(Vector2(x + w * sx, y), 3 * u, Color("1C141C"))
		if l.cut:
			for sx in [0.0, 1.0]:
				var d := 1.0 if sx == 0 else -1.0; var e0 := Vector2(x + w * sx + d * 5 * u, y); var e1 := e0 + Vector2(d * w * 0.17, 3 * u); to.draw_line(e0, e1, Color("9C7A4C"), 6 * u, true); for f in 4: to.draw_line(e1, e1 + Vector2(d * 11 * u, (f - 1) * 6 * u + 2 * u), Color("C9A66A"), 1.8 * u, true)
			ink(big, Vector2(cx, y + 8 * u), "CUT", 24 * u, PALE); continue
		var on := 0.80 + 0.20 * sin(tick * 0.02) if hot else 1.0; var half := (w / 2 - 6 * u) * k; var c := Color("FFC25E") if hot else Color("D2A060") if live else Color("7D6A54"); c = Color(c.r * on, c.g * on, c.b * on); var was: float = (w / 2 - 6 * u) * h.rope_was[i]
		to.draw_line(Vector2(x + 5 * u, y), Vector2(x + w - 5 * u, y), Color(c, 0.40), 1.6 * u); if h.rope_was[i] > k + 0.002: to.draw_line(Vector2(cx - was, y), Vector2(cx + was, y), Color("FFF6DC"), 8 * u)
		to.draw_line(Vector2(cx - half, y), Vector2(cx + half, y), c, 10 * u); to.draw_line(Vector2(cx - half, y - 3 * u), Vector2(cx + half, y - 3 * u), Color(1, 1, 0.9, 0.30), 2 * u); for j in int(half * 2 / (9 * u)): var px := cx - half + (j + 0.25) * 9 * u; to.draw_line(Vector2(px, y + 5 * u), Vector2(px + 6 * u, y - 5 * u), Color(0.28, 0.13, 0.08, 0.8), 2 * u, true)
		var ic := Vector2(cx, y + 26 * u); var cc := Color(PALE, 1.0 if live else 0.45); to.draw_circle(ic, 15 * u, Color(PLUM, 0.92)); to.draw_arc(ic, 15 * u, 0, TAU, 28, Color(GOLD, 1.0 if live else 0.4), 2 * u, true)
		if i == 2: piece(PackedVector2Array([ic + Vector2(-9, 6) * u, ic + Vector2(-10, -5) * u, ic + Vector2(-5, 0) * u, ic + Vector2(0, -8) * u, ic + Vector2(5, 0) * u, ic + Vector2(10, -5) * u, ic + Vector2(9, 6) * u]), cc)
		else: var d := 1.0 if i == 0 else -1.0; to.draw_line(ic + Vector2(-9 * d, 1) * u, ic + Vector2(1 * d, 1) * u, cc, 8 * u); for f in 3: to.draw_line(ic + Vector2(0, -2 + f * 3.4) * u, ic + Vector2(10 * d, -3 + f * 4) * u, cc, 2.4 * u, true)
	var bal: float = b.stg / b.N.full; var down: bool = b.st == "stagger"; if down: bal = clampf(1.0 - b.t / b.down_for(), 0, 1)
	var y2 := y + 50 * u; var w2 := w * 1.5; to.draw_line(Vector2(s.x / 2 - w2 / 2 - 3 * u, y2), Vector2(s.x / 2 + w2 / 2 + 3 * u, y2), Color(PLUM, 0.9), 9 * u); for sx in [-1.0, 1.0]: to.draw_circle(Vector2(s.x / 2 + sx * (w2 / 2 + 4 * u), y2), 5 * u, GOLD)
	if bal > 0.01: var full: bool = down or bal > 0.8 and tick % 200 < 100; to.draw_line(Vector2(s.x / 2 - w2 / 2 * bal, y2), Vector2(s.x / 2 + w2 / 2 * bal, y2), Color.WHITE if full else GOLD if b.tough <= 0 else Color("8C8468"), 5 * u)
## a paper band with folded ends; k = how far it is unrolled
func band(c: Vector2, half: float, hh: float, u: float, k: float, col := PAPER) -> void:
	var e := 1.0 - pow(1.0 - clampf(k, 0, 1), 3.0); var w := half * (0.35 + 0.65 * e); var t := 24 * u; var y0 := c.y - hh / 2; var y1 := c.y + hh / 2; var bow := 5 * u
	for d in [-1.0, 1.0]: piece(PackedVector2Array([Vector2(c.x + d * (w - 10 * u), y0 + 8 * u), Vector2(c.x + d * (w + t), y0 + 9 * u), Vector2(c.x + d * (w + t - 11 * u), c.y + 7 * u), Vector2(c.x + d * (w + t), y1 + 7 * u), Vector2(c.x + d * (w - 10 * u), y1 + 8 * u)]), Color(col.darkened(0.30), k), Color(INK, 0.5 * k), 1.2 * u); to.draw_colored_polygon(PackedVector2Array([Vector2(c.x + d * w, y1 - 1), Vector2(c.x + d * (w - 10 * u), y1 - 1), Vector2(c.x + d * (w - 10 * u), y1 + 8 * u)]), Color(col.darkened(0.62), k))
	var P := PackedVector2Array(); for i in 9: var q := i / 8.0 * 2 - 1; P.append(Vector2(c.x + q * w, y0 - bow * (1 - q * q)))
	for i in 9: var q := 1 - i / 8.0 * 2; P.append(Vector2(c.x + q * w, y1 - bow * (1 - q * q) * 0.6))
	piece(P, Color(col, 0.97 * k), Color(INK, 0.7 * k), 1.6 * u); for q in [[y0 + 4 * u, 1.0], [y1 - 4 * u, 0.6]]: var L := PackedVector2Array(); for i in 9: var z := i / 8.0 * 2 - 1; L.append(Vector2(c.x + z * (w - 7 * u), q[0] - bow * (1 - z * z) * q[1])) 
func _hint(s: Vector2, y: float, bigger: float, u: float, k: float, a: String, b: String) -> void:
	var s1 := 36 * bigger * u; var s2 := 24 * bigger * u; var w := maxf(wide(big, a, s1), wide(small, b, s2)) / 2 + 30 * u; var hh := (78 if b != "" else 50) * bigger * u; var cy := y + 3 * bigger * u; var x := s.x / 2; if h.touch: x = maxf(minf(x, h.btn.jump.c.x - h.btn.jump.r - w - 30 * u), w + 30 * u)      # the thumb is never on the words
	band(Vector2(x, cy), w, hh, u, k)
	ink(big, Vector2(x, y - 2 * bigger * u), a, s1, Color(INK, k)); if b == "": return
	ink(small, Vector2(x, y + 29 * bigger * u), b, s2, Color(TEAL, k))
## a big word: gold letters, a line that runs out to both sides
func word(at: Vector2, t: String, s: float, c: Color, u: float) -> void:
	h._text(big, at, t, s, c); var w := wide(big, t, s) / 2 + 16 * u; for d in [-1.0, 1.0]: for q in [[7.0, Color(PLUM, 0.85 * c.a)], [3.0, Color(GOLD, c.a)]]: to.draw_line(at + Vector2(d * w, -s * 0.33), at + Vector2(d * (w + 74 * u), -s * 0.33), q[1], q[0] * u, true); to.draw_circle(at + Vector2(d * (w + 80 * u), -s * 0.33), (q[0] * 0.5 + 3.5) * u, q[1])
## how much a blow took. A hard one stands on a torn star
func number(p: Vector2, t: String, s: float, c: Color, k: float, hard: bool, u: float) -> void:
	if hard:
		var P := PackedVector2Array(); var r: float = maxf(s * 0.86, wide(big, t, s) * 0.66) * (0.7 + 0.3 * minf(1, k * 14)); for i in 22: var a := i / 22.0 * TAU + 0.2; var q := r * (1.0 + 0.10 * sin(i * 5.1)) if i % 2 == 0 else r * 0.70; P.append(p + Vector2(cos(a) * q * 1.12, sin(a) * q * 0.80 - s * 0.34))
		piece(P, Color(RED, 0.92 * c.a), Color(INK, 0.8 * c.a), 2 * u)
	h._text(big, p, t, s, Color(PALE, c.a) if hard else c)
func _time(s: Vector2, u: float) -> void:
	var r := Rect2(s.x - 208 * u - h.inset.y, 28 * u, 122 * u, 38 * u); board(r, u)
func _stud(c: Vector2, r: float, u: float, a := 1.0, col := GOLD, lit := 0.0) -> void:
	to.draw_circle(c + Vector2(0, 3) * u, r, Color(0.05, 0.03, 0.06, 0.35 * a)); to.draw_circle(c, r, Color(PLUM.lerp(col, 0.35 * lit), 0.42 + 0.30 * a + 0.25 * lit)); to.draw_arc(c, r, 0, TAU, 48, Color(col, a), 4.5 * u, true); to.draw_arc(c, r - 7 * u, 0, TAU, 44, Color(col, 0.45 * a), 1.4 * u, true); to.draw_arc(c, r, PI * 1.1, PI * 1.6, 16, Color(PALE, a), 2 * u, true)
## his ten ropes on a small board: whole ones hang, cut ones are two ends. Behind the seventh hangs his crown, the last three are up there
func cords(s: Vector2, u: float) -> void:
	if h.m.w.strong and h.m.w.strong.q: strong(s, u); return
	var L: Array = h.m.w.stays.list; put(_cords, [s, u], [L.map(func(q): return q.cut), h.m.boss.limbs.map(func(l): return l.cut), roundi(h.rope_k * 12), h.m.clock < 9.0, h.m.guide.far.get("s", null) != null and h.m.guide.far.s.i, Time.get_ticks_msec() / 160])
func _strand(x: float, y: float, l: float, u: float, cut: bool, c: Color, pop: float) -> void:
	if cut:
		for d in [-1.0, 1.0]: var y0: float = y if d > 0 else y + l; var y1: float = y0 + d * l * 0.24; to.draw_line(Vector2(x, y0), Vector2(x, y1), Color("8A6A42"), 4 * u); for f in 3: to.draw_line(Vector2(x, y1), Vector2(x + (f - 1) * 4 * u, y1 + d * 5 * u), Color("8A6A42"), 1.5 * u, true)
		if pop > 0: to.draw_arc(Vector2(x, y + l / 2), (8 + 22 * (1 - pop)) * u, 0, TAU, 24, Color(1, 0.93, 0.7, pop), 4 * u, true)
		return
	to.draw_line(Vector2(x, y), Vector2(x, y + l), Color("2A1420"), 9 * u); to.draw_line(Vector2(x, y), Vector2(x, y + l), c, 6 * u); for i in 4: var yy := y + (i + 0.35) * l / 4; to.draw_line(Vector2(x - 3 * u, yy + 3 * u), Vector2(x + 3 * u, yy - 3 * u), Color("7A4A14"), 1.7 * u, true)
## one of the strong ones: his name, a string for every knot, and under it his balance. Full = he kneels, then the thread takes him
var bal := 0.0
func strong(s: Vector2, u: float) -> void:
	var z = h.m.w.strong.q; var open: bool = z.st == "open"; bal = lerpf(bal, z.bal / 100.0 if not open else 1.0 - 0.0 * z.t, 0.25); var w := 300 * u; var x := s.x / 2 - w / 2; var t := Time.get_ticks_msec() * 0.001; board(Rect2(x - 22 * u, 12 * u, w + 44 * u, 62 * u), u)
	for q in [[Vector2(1.5, 2) * u, Color("1C141C")], [Vector2.ZERO, PALE]]: ink(small, Vector2(s.x / 2 - 40 * u, 38 * u) + q[0], h.m.w.strong.NAME[z.kind], 27 * u, q[1])
	for i in 3: _strand(x + w - (62 - i * 26) * u, 17 * u, 24 * u, u * 0.85, i >= z.knots, GOLD, 0.0)
	var b := Rect2(x, 52 * u, w, 13 * u); to.draw_rect(b, Color("1C1230")); to.draw_rect(Rect2(b.position, Vector2(w * clampf(bal, 0, 1), b.size.y)), GOLD if not open else GOLD.lerp(Color.WHITE, 0.5 + 0.5 * sin(t * 14.0))); to.draw_rect(b, GOLD, false, 2 * u); for i in range(1, 4): to.draw_line(Vector2(x + w * i / 4.0, 52 * u), Vector2(x + w * i / 4.0, 65 * u), Color("1C1230", 0.6), 2 * u)
	var say := "GRAB WITH THE THREAD" if open else "BREAK THE BALANCE"; for q in [[Vector2(1.5, 2) * u, Color("1C141C")], [Vector2.ZERO, GOLD if open else PALE]]: ink(small, Vector2(s.x / 2, 98 * u) + q[0], say, 24 * u, q[1])
func _cords(s: Vector2, u: float) -> void:
	var L: Array = h.m.w.stays.list; var step := 25 * u; var gap := 44 * u; var w := step * 8 + gap; var x := s.x / 2 - w / 2; var y := 24 * u; var l := 32 * u; var next = h.m.guide.far.get("s", null); board(Rect2(x - 20 * u, 12 * u, w + 40 * u, 56 * u), u)
	for i in 7: var on: bool = next != null and next.i == i; var lift := (2.0 * sin(Time.get_ticks_msec() * 0.008) if on else 0.0) * u; _strand(x + i * step, y + lift, l, u * (1.25 if on else 1.0), L[i].cut, PALE if on else GOLD, h.rope_k if h.rope_i == i else 0.0)
	var ic := Vector2(x + step * 6 + gap * 0.5, y + l * 0.5); piece(PackedVector2Array([ic + Vector2(-10, 8) * u, ic + Vector2(-12, -7) * u, ic + Vector2(-5, 0) * u, ic + Vector2(0, -11) * u, ic + Vector2(5, 0) * u, ic + Vector2(12, -7) * u, ic + Vector2(10, 8) * u]), Color("E0333A"), GOLD, 1.5 * u)
	for i in 3: _strand(x + step * 6 + gap + i * step, y, l, u, h.m.boss.limbs[i].cut, Color("B98A4C"), 0.0)
	if h.m.clock < 9.0: ink(small, Vector2(s.x / 2, 94 * u) + Vector2(1.5, 2) * u, "CUT HIS ROPES", 28 * u, Color("1C141C")); ink(small, Vector2(s.x / 2, 94 * u), "CUT HIS ROPES", 28 * u, PALE)
## THE STOLEN SKY: five constellations on a strip of night. What he has lit shines, a whole one is sewn together
const SHAPES := [[Vector2(-1, 0.6), Vector2(-0.55, -0.1), Vector2(-0.1, 0.25), Vector2(0.4, -0.5), Vector2(0.95, -0.2)], [Vector2(-1, -0.3), Vector2(-0.6, 0.5), Vector2(0, 0.65), Vector2(0.6, 0.45), Vector2(1, -0.35), Vector2(0.1, -0.6)], [Vector2(-1, 0.5), Vector2(-0.8, -0.5), Vector2(-0.3, 0.1), Vector2(0.1, -0.65), Vector2(0.5, 0.1), Vector2(0.95, -0.45)], [Vector2(-1, -0.1), Vector2(-0.5, -0.5), Vector2(0.1, -0.35), Vector2(0.55, 0.1), Vector2(0.95, 0.55), Vector2(0.95, -0.4)], [Vector2(0, 0.7), Vector2(-0.85, -0.1), Vector2(-0.45, -0.6), Vector2(0.45, -0.6), Vector2(0.85, -0.1)]]
func stars(s: Vector2, u: float) -> void: var k = h.m.w.sky; put(_stars, [s, u], [k.stars.map(func(q): return q.lit), k.cuts(), h.m.clock < 8.0])
func _stars(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; var step := 74 * u; var x0 := s.x / 2 - step * 2.0; var y := 42 * u; var r := Rect2(x0 - 46 * u, 10 * u, step * 4 + 92 * u, 64 * u); to.draw_colored_polygon(_cut(r, 14 * u, Vector2(0, 4) * u), Color(0.02, 0.02, 0.12, 0.4)); var P := _cut(r, 14 * u, Vector2.ZERO); to.draw_colored_polygon(P, Color("1B1A6A", 0.88)); P.append(P[0]); to.draw_polyline(P, Color("FFC64A"), 3 * u, true)
	for g in 5:
		var L: Array = k.stars.filter(func(q): return q.g == g); var c := Vector2(x0 + g * step, y); var S: Array = SHAPES[g]; var full: bool = k.whole[g]; var Q := []; for i in L.size(): var v: Vector2 = S[i % S.size()]; Q.append(c + Vector2(v.x * 27, v.y * 20) * u)
		for i in Q.size() - 1: to.draw_line(Q[i], Q[i + 1], Color("FFC64A") if L[i].lit and L[i + 1].lit else Color(0.62, 0.66, 1.0, 0.22), (3.0 if full else 1.8) * u, true)
		for i in Q.size(): var on: bool = L[i].lit; to.draw_circle(Q[i], (6.0 if on else 3.6) * u, Color("FFF3D0") if on else Color(0.62, 0.68, 1.0, 0.65)); if on: to.draw_arc(Q[i], 7.0 * u, 0, TAU, 14, Color("FFB030"), 2 * u, true)
	if h.m.clock < 8.0: ink(small, Vector2(s.x / 2, 100 * u) + Vector2(1.5, 2) * u, "LIGHT THE STARS", 28 * u, Color("14124A")); ink(small, Vector2(s.x / 2, 100 * u), "LIGHT THE STARS", 28 * u, PALE)
func goal(s: Vector2, u: float) -> void:
	if h.m.heaven.KEY == "fleet": fleet(s, u)
	elif h.m.heaven.KEY == "duel": duel(s, u)
	else: stars(s, u)
## THE DUEL: his life is a red thread, and it gets shorter. Under it your knot, which gets fuller. In the two worlds the same line is the border, at the last it is what you have sewn. A name on both, so that not the colour alone says whose it is
const NIGHT_ := Color("120F3E"); const HIS := Color("FF3A54"); const MINE := Color("5CF0FF"); var his_ := 1.0; var his_at := -1; var pos_ := 0.0
func duel(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; put(_duel, [s, u], [k.at, k.knot >= 100.0, k.deep.k]); var w := 460.0 * u; var x0 := s.x / 2 - w / 2; var y := 40 * u; var t := Time.get_ticks_msec() * 0.001; var v: float = clampf(k.him.hp / maxf(1.0, k.him.HP), 0, 1)
	if k.at == 4: v = 1.0 - k.sewn / k.M.need
	if his_at != k.at: his_at = k.at; his_ = v
	his_ = maxf(v, move_toward(his_, v, 0.006)); var mid := x0 + w * (1.0 - v)
	if k.at == 4: h.draw_line(Vector2(x0, y), Vector2(mid, y), MINE, 13 * u); for i in int((mid - x0) / (15 * u)): var x := x0 + (i + 0.5) * 15 * u; h.draw_line(Vector2(x - 4 * u, y + 6 * u), Vector2(x + 4 * u, y - 6 * u), NIGHT_, 2.4 * u)
	h.draw_line(Vector2(x0 + w * (1.0 - his_), y), Vector2(x0 + w, y), Color(1, 0.95, 0.92, 0.85), 13 * u); h.draw_line(Vector2(mid, y), Vector2(x0 + w, y), HIS, 13 * u); if v > 0.01: h.draw_colored_polygon(PackedVector2Array([Vector2(mid - 9 * u, y), Vector2(mid + 3 * u, y - 13 * u), Vector2(mid + 3 * u, y + 13 * u)]), Color.WHITE)
	if k.at == 3: for i in [1, 2]: h.draw_line(Vector2(x0 + w * i / 3.0, y - 9 * u), Vector2(x0 + w * i / 3.0, y + 9 * u), NIGHT_, 5 * u)
	if k.at < 3:      # what is left of his balance: full = he goes down on his knees
		var g: float = 1.0 if k.him.st in ["broken", "rain"] else k.pos / 100.0; pos_ = lerpf(pos_, g, 0.22); var y2 := 58 * u; h.draw_line(Vector2(x0, y2), Vector2(x0 + w, y2), Color(1, 1, 1, 0.14), 7 * u); var hot: bool = g > 0.75; var c := Color.WHITE.lerp(GOLD, 0.5 + 0.5 * sin(t * 16.0)) if hot else GOLD; if pos_ > 0.01: h.draw_line(Vector2(s.x / 2 - w / 2 * pos_, y2), Vector2(s.x / 2 + w / 2 * pos_, y2), c, (7 if not hot else 10) * u)
	if k.at < 3:      # the knot
		var kx := s.x / 2 - 90 * u; var ky := 90 * u; var f: float = k.knot / 100.0; var full: bool = f >= 1.0; h.draw_line(Vector2(kx, ky), Vector2(kx + 180 * u, ky), Color(NIGHT_, 0.85), 10 * u); var P := PackedVector2Array(); for i in 1 + int(60 * f): P.append(Vector2(kx + 180 * u * i / 60.0, ky + 4.5 * u * sin(i * 0.95 + (t * 14.0 if full else 0.0)))); if P.size() > 1: h.draw_polyline(P, Color(MINE, 0.75 + 0.25 * sin(t * 12.0)) if full else MINE, 3.2 * u, true)
	if k.chain > 1: _chain(s, u, k)
func _duel(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; var r := Rect2(s.x / 2 - 250 * u, 14 * u, 500 * u, (52 if k.at > 2 else 60) * u); to.draw_colored_polygon(_cut(r, 14 * u, Vector2(0, 4) * u), Color(0.02, 0.02, 0.12, 0.4)); var B := _cut(r, 14 * u, Vector2.ZERO); to.draw_colored_polygon(B, Color(NIGHT_, 0.92)); B.append(B[0]); to.draw_polyline(B, Color("FFC64A"), 3 * u, true)
	if k.at < 3: ink(small, Vector2(s.x / 2 - 116 * u, 98 * u), "KNOT", 24 * u, MINE)
	var far_ := 298.0 if k.at < 3 else 322.0; var L: Array = ["", "SEVER"] if k.at < 3 else ["", "HIS EYES"] if k.at == 3 else ["SEWN", "CUT"]; ink(small, Vector2(s.x / 2 + far_ * u, 49 * u) + Vector2(1.5, 2) * u, L[1], 28 * u, NIGHT_); ink(small, Vector2(s.x / 2 + far_ * u, 49 * u), L[1], 28 * u, Color("FF8494")); if L[0] != "": ink(small, Vector2(s.x / 2 - far_ * u, 49 * u) + Vector2(1.5, 2) * u, L[0], 28 * u, NIGHT_); ink(small, Vector2(s.x / 2 - far_ * u, 49 * u), L[0], 28 * u, MINE)
## BURN HIS FLEET: his five ships; the one he is on shines and shows how many guns it has left, what has sunk is broken in two. Beside it how many blows without a break, and how long it still counts
func fleet(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; var at := -1; var o = k.here(h.m.pl.p.x); if o: at = o.i
	var guns: int = k.guns_left(o) if o else 0; put(_fleet, [s, u], [k.ships.map(func(q): return q.gone), at, guns, o != null and o.open, h.m.clock < 8.0, Time.get_ticks_msec() / 90 if o and o.open else 0]); if k.chain > 1: _chain(s, u, k)
func _hull(c: Vector2, u: float, a := 0.0, part := 0) -> PackedVector2Array:
	var P := PackedVector2Array(); var L := [Vector2(-27, -3), Vector2(27, -5), Vector2(20, 9), Vector2(-17, 9)] if part == 0 else [Vector2(-27, -3), Vector2(-3, -3), Vector2(-7, 9), Vector2(-17, 9)] if part == 1 else [Vector2(2, -4), Vector2(27, -5), Vector2(20, 9), Vector2(-3, 9)]
	for q in L: P.append(c + (q as Vector2).rotated(a) * u)
	return P
func _fleet(s: Vector2, u: float) -> void:
	var k = h.m.w.sky; var step := 76 * u; var x0 := s.x / 2 - step * 2.0; var y := 44 * u; var r := Rect2(x0 - 48 * u, 10 * u, step * 4 + 96 * u, 64 * u); to.draw_colored_polygon(_cut(r, 14 * u, Vector2(0, 4) * u), Color(0.02, 0.02, 0.12, 0.4)); var B := _cut(r, 14 * u, Vector2.ZERO); to.draw_colored_polygon(B, Color("1B1A6A", 0.90)); B.append(B[0]); to.draw_polyline(B, Color("FFC64A"), 3 * u, true)
	var o = k.here(h.m.pl.p.x)
	for i in 5:
		var q = k.ships[i]; var c := Vector2(x0 + i * step, y); var on: bool = o == q
		if q.gone: to.draw_colored_polygon(_hull(c + Vector2(-2, 5) * u, u, 0.45, 1), Color("FF8A34")); to.draw_colored_polygon(_hull(c + Vector2(3, 5) * u, u, -0.45, 2), Color("FF8A34")); continue
		var col := Color("FFF3D0") if on else Color(0.62, 0.66, 1.0, 0.62); to.draw_colored_polygon(_hull(c, u), col); to.draw_line(c + Vector2(0, -4) * u, c + Vector2(0, -24) * u, col, 2.5 * u); for z in [-1, 1]: to.draw_colored_polygon(PackedVector2Array([c + Vector2(3 * z, -23) * u, c + Vector2(17 * z, -9) * u, c + Vector2(3 * z, -7) * u]), col)
	if o and not o.gone and o.i != 2 and h.m.clock >= 8.0:
		var c := Vector2(x0 + o.i * step, 92 * u); if o.open: var b := 1.0 + 0.2 * sin(Time.get_ticks_msec() * 0.012); to.draw_circle(c + Vector2(-5, -2) * u * b, 7 * u * b, Color("FF4A5E")); to.draw_circle(c + Vector2(5, -2) * u * b, 7 * u * b, Color("FF4A5E")); to.draw_colored_polygon(PackedVector2Array([c + Vector2(-12, 1) * u * b, c + Vector2(12, 1) * u * b, c + Vector2(0, 15) * u * b]), Color("FF4A5E"))
		else: var n: int = o.guns.size(); for i in n: var q := c + Vector2((i - (n - 1) / 2.0) * 21, 0) * u; to.draw_circle(q, 7.5 * u, Color("14124A")); to.draw_circle(q, 5.5 * u, Color("FFC64A") if o.guns[i].on else Color(0.62, 0.66, 1.0, 0.25))
	if h.m.clock < 8.0: ink(small, Vector2(s.x / 2, 100 * u) + Vector2(1.5, 2) * u, "SINK HIS 5 SHIPS", 28 * u, Color("14124A")); ink(small, Vector2(s.x / 2, 100 * u), "SINK HIS 5 SHIPS", 28 * u, PALE)
func _chain(s: Vector2, u: float, k) -> void:      # written anew every frame: it is one word and one line
	var W = h.m.heaven; var pop := exp(-W.chain_pop * 11.0); var gold: bool = W.last_gold < 0.7; var c := Vector2(s.x - 128 * u - h.inset.y, 156 * u); var z := (62.0 + 26.0 * pop + minf(k.chain, 40) * 0.5) * u; var col := GOLD if gold else PALE; var t := "x%d" % k.chain
	ink(h.bebas, c + Vector2(3, 4) * u, t, z, Color("14124A")); ink(h.bebas, c, t, z, col); var left := clampf(1.0 - k.chain_t / k.M.chain, 0, 1); h.draw_line(c + Vector2(-52, 20) * u, c + Vector2(52, 20) * u, Color("14124A", 0.7), 9 * u); h.draw_line(c + Vector2(-50, 20) * u, c + Vector2(-50 + 100 * left, 20) * u, Color("FF4A5E") if left < 0.3 else col, 5 * u)
	if gold: var a: float = 1.0 - W.last_gold / 0.7; ink(small, c + Vector2(1.5, 52) * u, "GOLD", 30 * u, Color("14124A", a)); ink(small, c + Vector2(0, 50) * u, "GOLD", 30 * u, Color(GOLD, a))
## where the next one is
func arrow(s: Vector2, u: float, side: float, far: float) -> void:
	var c := Vector2(s.x - (62 * u + h.inset.y) if side > 0 else 62 * u + h.inset.x, s.y * 0.36); var n := sin(Time.get_ticks_msec() * 0.006) * 5 * u * side; var r := Rect2(c - Vector2(46, 26) * u, Vector2(92, 52) * u)
	var P := PackedVector2Array([Vector2(-44, -24), Vector2(22, -24), Vector2(50, 0), Vector2(22, 24), Vector2(-44, 24)]); for i in P.size(): P[i] = c + Vector2(P[i].x * side * u + n, P[i].y * u)
	h.draw_colored_polygon(P, PLUM); P.append(P[0]); h.draw_polyline(P, GOLD, 4 * u, true); var x := c.x - 26 * u * side + n; h.draw_line(Vector2(x, r.position.y + 10 * u), Vector2(x, r.end.y - 10 * u), GOLD, 7 * u); for i in 3: var yy := r.position.y + (16 + i * 9) * u; h.draw_line(Vector2(x - 3 * u, yy + 3 * u), Vector2(x + 3 * u, yy - 3 * u), Color("7A4A14"), 1.8 * u)
	var t := "%d m" % maxi(1, int(far)); ink(small, Vector2(c.x + 8 * u * side + n, c.y + 9 * u), t, 25 * u, PALE)
## one sign on the thing itself: the button as it looks under his thumb, and a word. The tail points at the thing
func sign(s: Vector2, u: float, at: Vector2, k: String, say: String, a: float, go: bool) -> void:
	var big_ := 1.22 if go else 1.0 + 0.04 * sin(Time.get_ticks_msec() * 0.010); u *= big_ * (0.6 + 0.4 * a); var fs := 34 * u; var w := wide(small, say, fs); var r := 27 * u; var half := (w + r * 2 + 26 * u) / 2; var c := at - Vector2(0, 46 * u); var m = h.m
	c.x = clampf(c.x, half + 14 * u, s.x - half - 14 * u); c.y = clampf(c.y, (150 if m.heaven and m.clock < 8.0 else 128) * u, s.y - 150 * u); if h.touch and c.x + half > h.btn.hit.c.x - h.btn.hit.r - 20 * u and c.y > h.btn.dash.c.y - h.btn.dash.r - 50 * u: c.y = h.btn.dash.c.y - h.btn.dash.r - 50 * u      # never under his thumb
	var col := GOLD if not go else Color("8DF58A"); var tail := (at - c).limit_length(60 * u); var body := _cut(Rect2(c - Vector2(half, 32 * u), Vector2(half * 2, 64 * u)), 12 * u, Vector2.ZERO)
	h.draw_colored_polygon(PackedVector2Array([c + Vector2(-13 * u, 26 * u), c + Vector2(13 * u, 26 * u), c + Vector2(tail.x * 0.5, maxf(44 * u, tail.y))]), Color(col, a)); h.draw_colored_polygon(body, Color(PLUM, 0.96 * a)); body.append(body[0]); h.draw_polyline(body, Color(col, a), 4 * u, true)
	if k == "": ink(small, c + Vector2(0, fs * 0.34), say, fs, Color(PALE, a)); return      # nothing to press: only the word
	var b := c + Vector2(-half + r + 9 * u, 0); h.draw_circle(b, r, Color(col, a)); h.draw_circle(b, r - 4 * u, Color(INK, a)); if h.touch: h._icon(k, b, r * 0.52, Color(1, 1, 1, a), u * 0.62)
	if not h.touch: var t: String = h.PADS[k] if m.pad else "D" if k == "move" else m.prefs.name_of(k); var z := 30 * u; z *= minf(1.0, r * 1.6 / wide(small, t, z)); ink(small, b + Vector2(0, z * 0.34), t, z, Color(1, 1, 1, a))
	ink(small, c + Vector2(r + 3 * u, fs * 0.34), say, fs, Color(PALE if not go else Color("D6FFD2"), a))
