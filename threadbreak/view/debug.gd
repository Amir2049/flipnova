extends Control
# FOR THE ONE WHO TUNES IT (--debug): what the rules see, drawn over the picture. F6 stops the game, F7 goes on by one frame of 1/60 s, F8 shows and hides this, F9 runs at a quarter of the speed.
# green he    red what hurts now (thin: what is about to)    yellow his blow    purple the weak point    orange what can be met with HIT, and when    cyan where the thread can go (with its score), its speed and the way he flies if he lets go
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
var m; var on := true; var crawl := false; var frozen := false; var once := 0; var font: Font
func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; font = load("res://fonts/rajdhani-latin-700-normal.woff2")
func key(k: int) -> void:
	match k:
		KEY_F6: frozen = not frozen
		KEY_F7: once = 2
		KEY_F9: crawl = not crawl
		KEY_F8: on = not on; queue_redraw()
## frozen: the time that has gathered is thrown away, two steps of the rules are one frame
func hold() -> void: if frozen: m.acc = 0.0; if once > 0: m.acc = T.DT * (once + 0.01); once = 0
func _process(_dt: float) -> void: queue_redraw()
func at(p: Vector2) -> Vector2: return m.cam.unproject_position(Vector3(p.x, p.y, 0)) * size / Vector2(m.get_viewport().get_visible_rect().size)
func box(r: Rect2, c: Color, full := true) -> void:
	var a := at(Vector2(r.position.x, r.end.y)); var b := at(Vector2(r.end.x, r.position.y)); var q := Rect2(a, b - a); if full: draw_rect(q, Color(c.r, c.g, c.b, 0.22))
	draw_rect(q, c, false, 2.0 if full else 1.0)
func arrow(p: Vector2, v: Vector2, c: Color) -> void: if v.length() > 0.3: draw_line(at(p), at(p + v), c, 3.0); draw_circle(at(p + v), 4.0, c)
func note(p: Vector2, s: String, c := Color.WHITE, sz := 15) -> void: draw_string_outline(font, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, 4, Color.BLACK); draw_string(font, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)
func _draw() -> void:
	if not on or m.pl == null or m.w == null or m.kind != "beast": return
	var pl = m.pl; var b = m.boss; var w = m.w; var red := Color(1, 0.15, 0.1); var or_ := Color(1, 0.6, 0.1); var cy := Color(0.3, 0.95, 1)
	box(pl.body(), Color(0.3, 1, 0.3)); arrow(pl.p, pl.v * 0.12, Color(0.3, 1, 0.3))
	# his blow
	if pl.hit_t >= 0:
		var o: Dictionary = K.A[pl.id]; var live: bool = pl.hit_t > pl._up() and pl.hit_t < pl._up() + o.f[1] * K.F; var wide := acos(clampf(o.cone, -1, 1)); var pts := PackedVector2Array([at(pl.p)]); for i in 21: pts.append(at(pl.p + pl.hit_dir.rotated(lerpf(-wide, wide, i / 20.0)) * o.reach))
		if live: draw_colored_polygon(pts, Color(1, 1, 0.1, 0.25))
		pts.append(pts[0]); draw_polyline(pts, Color(1, 1, 0.1, 1.0 if live else 0.4), 2.0)
	# the beast
	if b.on:
		if b.st == "charge": box(b.body().grow(-0.25), red)
		else: box(b.body(), Color(0.7, 0.7, 0.7), false)
		if m.court: for q in b.limbs: if q.out and not q.cut: box(q.rope(), Color(0.8, 0.3, 1.0))
	if b.on and not m.court:
		box(b.core(), Color(0.8, 0.3, 1.0)); var a: float = b.body().end.x if b.face > 0 else b.body().position.x; if not b.soft(): draw_line(at(Vector2(a, b.y)), at(Vector2(a, b.y + b.H - 0.2)), Color(0.7, 0.75, 0.8), 6.0)      # the plates
		if b.st in ["tell_gore", "gore"]: box(b.gore(), red, b.st == "gore" and b.t < b.N.gore)
		if b.st in ["tell_tail", "tail"]: box(b.tail(), red, b.st == "tail" and b.t < b.N.tail)
		if b.st == "tell_shake": draw_arc(at(Vector2(b.x, b.y + b.H * 0.6)), at(Vector2(b.N.shake_r + 1.6, 0)).distance_to(at(Vector2.ZERO)), 0, TAU, 40, red, 1.0)
		var c: Array = m.Signs.coming(b, pl); if c[0] < 1.0: var hot: bool = c[0] < K.PARRY; draw_circle(at(c[1]), 26.0 if hot else 14.0, Color(or_.r, or_.g, or_.b, 0.8 if hot else 0.35)); note(at(c[1]) + Vector2(30, 0), "%d ms" % int(c[0] * 1000), or_)
	for q in b.waves: if q.go <= 0: box(Rect2(q.x - 0.45, q.y, 0.9, b.N.wave_h), red)
	for q in b.bolts: box(Rect2(q.p - Vector2(0.35, 0.35), Vector2(0.7, 0.7)), red if not q.mine else cy)
	for f in w.fires: box(Rect2(f.x0, f.y, f.x1 - f.x0, 0.5), red)
	if not w.trap.is_empty(): box(Rect2(w.trap.x - K.TRAP_W, w.trap.y, K.TRAP_W * 2, 0.5), cy)
	if pl.parry_t > 0: draw_arc(at(pl.p), 34, 0, TAU * pl.parry_t / K.PARRY, 24, or_, 5.0)
	# the thread
	for q in w.anchors:
		if not q.on or q.p.distance_to(pl.p) > 16: continue
		var d: Vector2 = q.p - pl.p; var why: Dictionary = pl.parts_of(q, pl._meant(pl.stick)); var sc: float = why.sum; var shut: bool = w.blocked(pl.p, q.p); draw_arc(at(q.p), 10, 0, TAU, 16, cy if not shut else Color(0.5, 0.5, 0.5), 2.0); note(at(q.p) + Vector2(12, -6), "%.1f m  %s%s" % [d.length(), "%.2f" % sc if sc > -9 else "-", " shut" if shut else ""], Color(0.7, 0.9, 1)); if q == pl.aim: draw_circle(at(q.p), 6, cy)
		if sc > -9: note(at(q.p) + Vector2(12, 10), "way %.2f  far %.2f  kept %.2f  kind %.2f" % [why.way, why.far, why.kept, why.kind], cy if q == pl.aim else Color(0.6, 0.7, 0.75), 13)
	if pl.a:
		var n: Vector2 = (pl.p - pl.a.p).normalized(); var tg := Vector2(-n.y, n.x); arrow(pl.p, tg * pl.v.dot(tg) * 0.12, cy); draw_line(at(pl.p), at(pl.a.p), cy if pl.taut else Color(0.4, 0.6, 0.7), 1.5); note(at(pl.p.lerp(pl.a.p, 0.5)) + Vector2(10, 0), "%.1f / %.1f m %s" % [pl.p.distance_to(pl.a.p), pl.length, "tight" if pl.taut else "slack"], cy)
		var p: Vector2 = pl.p; var v: Vector2 = pl.v * T.GAIN[T.tier(pl.ripe())]; for i in 24: v.y -= T.GRAV * (T.FALL if v.y < 0 else 1.0) / 30.0; p += v / 30.0; draw_circle(at(p), 2.5, cy)
	var y := 170.0; var l := []
	var o2: Dictionary = K.A.get(pl.id, {}); var fr := int(pl.hit_t * 60); var part := ""; if not o2.is_empty(): var up: float = pl._up() * 60; part = "wind up" if fr < up else "LIVE" if fr < up + o2.f[1] else "recover"
	l.append("BLOW %s #%d  frame %d of %d  %s  %s%s" % [K.NAME.get(pl.id, "-"), pl.serial, maxi(fr, 0), int(pl._whole() * 60) if not o2.is_empty() else 0, part, str(o2.get("f", "")), "  landed" if pl.hit_done and pl.id != "" else ""])
	l.append("speed %.1f of %.0f   floor %s   flow %d %s   lifts %d bounces %d" % [pl.speed(), T.CAP, pl.ground, pl.flow, str(pl.fams), pl.lifts, pl.bounces]); l.append("parry %.3f  alone %.2f  counter %.2f  fling %.2f  wind %.2f  trap %.1f  dash %.2f" % [pl.parry_t, minf(pl.alone, 9), pl.counter_t, pl.fling, pl.wind, pl.trap_cd, pl.dash_cd])
	l.append("BEAST %s %.2f s  phase %d  life %d  balance %.0f  steadier %.1f  rage %.1f of %.0f" % [b.st, b.t, b.phase + 1, b.hp, b.stg, b.tough, b.rage, (b.temper() if b.has_method("temper") else 1.0)])
	var pt := []; for k in (b.parts.ALL if not m.court else []): pt.append("%s %s" % [k, ["whole", "hurt", "LOOSE", "off"][b.parts.st(k)]])
	if m.court: for q in b.limbs: pt.append("%s rope %d%s" % [["left", "right", "head"][q.i], q.hp, " CUT" if q.cut else ""])
	l.append("PARTS " + "  ".join(PackedStringArray(pt)) + "   knots %d %s  unbound %.1f" % [pl.feats.size(), str(pl.feats), pl.free_t])
	if w.gear: l.append("GEAR %s %.1f s   lifts %s" % [w.gear.st, w.gear.t, str(w.gear.lifts.map(func(q): return snappedf(q.s.r.end.y - q.y0, 0.1)))])
	if b.st == "tell_over": l.append("OVERDRIVE %.2f of %.2f s  choke %.0f of %.0f" % [b.t, b.n("tell_over"), b.choke, b.N.choke]); box(b.path(), red, false)
	var y0: Dictionary = m.tally.q; l.append("SO FAR blows %d kinds  chains best %d %s  release %s  open %.0f%%" % [y0.blows.size(), y0.chain_best, str(y0.chains), str(y0.release), 100.0 * y0.open / maxf(1, y0.time)])
	for k in b.grips: if b.grips[k].on: box(Rect2(b.grips[k].p - Vector2(0.4, 0.4), Vector2(0.8, 0.8)), or_, false)
	l.append("TOKENS %d of 2   warned: %d   last %s" % [w.director.used(), w.director.wants.size(), str(w.director.log[-1].kind) if w.director.log.size() else "-"])
	if crawl: l.append("QUARTER SPEED: F9")
	if frozen: l.append("STOPPED: F7 = one frame on")
	for s in l: note(Vector2(28, y), s, Color(1, 1, 0.8), 17); y += 21
