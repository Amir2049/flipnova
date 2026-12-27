extends "res://view/thread.gd"
# THREADS BETWEEN TWO THINGS, and the iron they hang on. Only reads sim/ties.gd. The threads are the same ribbon as his own; how hard one pulls is seen without a number:
#   calm = a thin quiet line      it builds up = brighter, it trembles      strong = gold, thick      about to snap = white and red, frayed
#   an ELASTIC one carries pulses that run to its middle, a TIGHT one has a bar at each end: one can stand on it
const Ties := preload("res://sim/ties.gd")
const CY := Color("64F5FF"); const GD := Color("FFD35C"); const RD := Color("FF5049")
var kit; var iron: Material; var brass: Material; var dark: Material; var rust: Material; var nodes := {}; var wheels := []; var pegs := []; var turned := 0.0; var beast = null; var marks_ := {}; var tail_ := []; var loose_k := 0.0
func build(w, place, k) -> void:
	kit = k; iron = place.metal(Color("39424A"), {"rusty": 0.30, "worn": 1.0, "panel": 0.0, "local": true}); brass = place.metal(Color("B07A35"), {"rusty": 0.12, "worn": 0.8, "panel": 0.0, "metal": 0.8, "local": true}); dark = place.metal(Color("171D23"), {"rusty": 0.3, "worn": 0.6, "panel": 0.0, "local": true}); rust = place.metal(Color("8E3A22"), {"rusty": 0.45, "worn": 0.9, "panel": 0.0, "local": true})
	for a in w.anchors: if a.kind == "winch": _winch(a)
	for i in 4: var n := _part_of(null, kit.rod(0.10, 0.42, 6, 0.04), brass, Vector3.ZERO); n.visible = false; pegs.append(n)
func _part_of(n, mesh: Mesh, m: Material, at: Vector3, turn := Vector3.ZERO) -> MeshInstance3D:
	var q := MeshInstance3D.new(); q.mesh = mesh; q.material_override = m; q.position = at; q.rotation = turn; if n: n.add_child(q)
	else: q.set_as_top_level(true); add_child(q)
	return q
## a drum with a handle: it turns while it winds
func _winch(a) -> void:
	var n := Node3D.new(); n.set_as_top_level(true); add_child(n); n.position = Vector3(a.p.x, a.p.y, 0); _part_of(n, kit.box(1.1, 1.3, 0.30), dark, Vector3(0, 0, -0.55))
	var d := Node3D.new(); n.add_child(d); _part_of(d, kit.rod(0.40, 0.50, 16), brass, Vector3(0, 0, -0.1), Vector3(PI / 2, 0, 0)); for z in [-0.36, 0.18]: _part_of(d, kit.rod(0.56, 0.08, 18), iron, Vector3(0, 0, z), Vector3(PI / 2, 0, 0))
	for i in 3: _part_of(d, kit.box(1.02, 0.10, 0.06), dark, Vector3(0, 0, 0.25), Vector3(0, 0, i * PI / 3))
	wheels.append([d, a, _mark(n)])
## a small square on its corner: a thread holds here. Round = he can swing from it, square = only for tying
func _mark(n: Node3D) -> StandardMaterial3D:
	var m := Kit.lamp(Kit.LIGHT, 1.2); var r := _part_of(n, kit.ring(0.17, 0.27, 4, 4), m, Vector3(0, 0, 0.66), Vector3(PI / 2, 0, 0)); r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return m
func _thing_node(t) -> Array:
	var n := Node3D.new(); n.set_as_top_level(true); add_child(n); var body := Node3D.new(); n.add_child(body); var links := []; var h: Vector2 = t.half
	if t.kind == "weight":      # cast iron with two brass bands, a bolt at each corner, red paint where it hits
		_part_of(body, kit.box(h.x * 2, h.y * 2, 1.2, 0.12), iron, Vector3.ZERO); for y in [-0.36, 0.36]: _part_of(body, kit.box(h.x * 2 + 0.08, 0.16, 1.28, 0.03), brass, Vector3(0, y, 0))
		_part_of(body, kit.box(h.x * 1.7, 0.18, 1.0, 0.04), rust, Vector3(0, -h.y - 0.04, 0)); _part_of(body, kit.ring(0.16, 0.30, 16), brass, Vector3(0, h.y + 0.18, 0), Vector3(PI / 2, 0, 0))
		var mesh: Mesh = kit.ring(0.09, 0.17, 10, 5); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh; mm.instance_count = 60; var c := MultiMeshInstance3D.new(); c.multimesh = mm; c.material_override = dark; c.set_as_top_level(true); c.custom_aabb = Kit.EVERYWHERE; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(c); links = [c, mm]
	elif beast and t.kind != "plate": beast.piece(t.kind, body)      # a wheel, its armour, a horn
	else:      # a plate the beast has lost
		_part_of(body, kit.box(h.x * 2, h.y * 2, 1.1, 0.06), rust, Vector3.ZERO, Vector3(0, 0, 0)); _part_of(body, kit.box(h.x * 1.2, h.y * 2 + 0.10, 0.5, 0.03), brass, Vector3.ZERO); for x in [-0.6, 0.6]: _part_of(body, kit.ball(0.07, 6), iron, Vector3(x, h.y, 0.4))
	return [n, body, links, _mark(body)]
func _chain(mm: MultiMesh, a: Vector2, b: Vector2) -> void:
	var d := b - a; var l := d.length(); var k := mini(mm.instance_count, int(l / 0.25)); mm.visible_instance_count = k; var turn := atan2(d.x, -d.y)
	for i in k: var p := a + d * ((i + 0.5) / k); mm.set_instance_transform(i, Transform3D(Basis(Vector3(0, 0, 1), turn) * Basis(Vector3(0, 1, 0), PI / 2 * (i % 2)) * Basis(Vector3(1, 0, 0), PI / 2) * Basis.from_scale(Vector3(0.8, 1, 1.25)), Vector3(p.x, p.y, 0)))
## [colour, how thick, how it trembles] for how hard it pulls
static func look(k: float, time: float) -> Array:
	match Ties.stage(k):
		0: return [CY * 0.9, 2.0, 0.0]
		1: return [CY.lerp(Color.WHITE, (k - 0.4) / 0.3 * 0.7), 2.3, 0.012]
		2: return [GD, 2.9, 0.03]
	return [RD.lerp(Color.WHITE, 0.25), 3.1, 0.07]      # no flashing: it trembles, and it frays (_fray)
func _cord(a: Vector2, b: Vector2, l, time: float) -> Array:
	var out := []; var q := look(l.ten, time); var d := b - a; var n := Vector2(-d.y, d.x).normalized(); var k := 24; var sag: float = (0.08 + Ties.SAG * l.draw) if l.at >= 0 else 0.0
	for i in k + 1:
		var u := i / float(k); var p := a + d * u; p += n * sin(u * PI) * sin(time * 60 + u * 9) * (q[2] + 0.16 * maxf(0, 1.0 - l.age * 4)); if sag > 0: p.y -= sag * minf(u / maxf(l.at, 0.02), (1 - u) / maxf(1 - l.at, 0.02)) * sqrt(4 * l.at * (1 - l.at))
		out.append(Vector3(p.x, p.y, 0.45))
	return out
func _draw(pts: Array, c: Color, w: float, soft := 0.24) -> void:
	_strip(pts, (w + 5.0) * px, Color(0.01, 0.03, 0.05, 0.40), edge, true); _strip(pts, (w + 1.5) * px, Color(0.01, 0.03, 0.05, 0.9), edge); c.a = soft; _strip(pts, (w + 5.5) * px, c, light, true); c.a = 1.0; _strip(pts, w * px, c, light); _strip(pts, w * 0.4 * px, Color(0.5, 0.5, 0.5), light)
func _cross(at: Vector2, r: float, c: Color) -> void: for s in [-1.0, 1.0]: var q := [Vector3(at.x - r, at.y - r * s, 1.6), Vector3(at.x + r, at.y + r * s, 1.6)]; _strip(q, 4.5 * px, Color(0.01, 0.03, 0.05, 0.8), edge); _strip(q, 2.4 * px, c, light)
func _hoop(at: Vector2, r: float, c: Color, w: float, from := 0.0, to := TAU) -> void:
	var q := []; for i in 25: var a := lerpf(from, to, i / 24.0); q.append(Vector3(at.x + cos(a) * r, at.y + sin(a) * r, 1.6))
	_strip(q, (w + 1.5) * px, Color(0.01, 0.03, 0.05, 0.7), edge); _strip(q, w * px, c, light)
## everything of a frame. hand: the end he carries is in it
func show_all(dt: float, time: float, w, pl, hand: Vector2) -> void:
	im.clear_surfaces(); var t = w.ties; beast_b = t.b; var live := {}; var peg_n := 0
	for q in t.things:
		if not nodes.has(q): nodes[q] = _thing_node(q)
		live[q] = true; var n: Array = nodes[q]; n[0].visible = absf(q.p.x - pl.p.x) < 40; if n[2]: n[2][0].visible = n[0].visible
		if not n[0].visible: continue
		var lean := 0.0; if q.long > 0 and (q.hang or q.rise): var d: Vector2 = q.top - q.p; lean = -atan2(d.x, d.y)
		n[0].position = Vector3(q.p.x, q.p.y, 0); n[1].rotation.z = lean + q.turn; n[3].emission_energy_multiplier = 1.2 if q.an.on else 0.15; n[3].emission = CY if t.carry and pl.aim == q.an else Kit.LIGHT
		if n[2]: _chain(n[2][1], q.top, q.p + Vector2(0, q.half.y + 0.3).rotated(lean) if q.hang or q.rise else q.top - Vector2(0, minf(3.0, q.long * 0.3)))
	for q in nodes.keys():
		if live.has(q): continue
		nodes[q][0].queue_free(); if nodes[q][2]: nodes[q][2][0].queue_free()
		nodes.erase(q)
	_grips(pl, t)
	for q in wheels:
		var on := false; for l in t.lines: on = on or q[1] in [l.a, l.b] and not l.tight and l.ten < 0.98
		if on: q[0].rotation.z -= dt * (9.0 if q[1].wind < 6.0 else 17.0)
		q[2].emission = CY if t.carry and pl.aim == q[1] else Kit.LIGHT
	for l in t.lines:
		var c := look(l.ten, time); var pts := _cord(l.a.p, l.b.p, l, time); var old: float = 1.0 if l.t > 2.0 else 0.45 + 0.55 * absf(sin(time * 9)); var cc: Color = c[0] * old; _draw(pts, cc, c[1], 0.20 + 0.20 * l.ten)
		if Ties.stage(l.ten) == 3: _fray(l.a.p, l.b.p, time)
		if l.tight: _ends(l, cc)
		if not l.tight and l.ten > 0.15: for i in 2: var u := fmod(time * (0.8 + 2.0 * l.ten), 1.0) * 0.5; cc.a = 0.6 * l.ten; _strip(_part(pts, u if i == 0 else 1.0 - u, 0.10), 8 * px, cc, light, true)
		for e in [l.a, l.b]: if e.kind == "peg" and peg_n < 4: pegs[peg_n].visible = true; pegs[peg_n].position = Vector3(e.p.x, e.p.y + 0.1, 0.2); peg_n += 1
	for i in range(peg_n, 4): pegs[i].visible = false
	if t.carry:      # one end is tied, the other is in his hand
		var a: Vector2 = t.carry.p; var d := hand.distance_to(a); var warn: bool = t.carry_t < 1.5 and fmod(time, 0.4) < 0.2; var c := CY if not warn else Color("536875")
		var pts := _line(hand, a, clampf(3.0 - d * 0.2, 0.1, 2.0), 0.0, time, 1.0); var low: float = minf(hand.y, a.y) - 0.1; if a.y < hand.y: for i in pts.size(): pts[i].y = maxf(pts[i].y, low)      # it lies on the floor, not in it
		_draw(pts, c, 1.9); _hoop(a, 0.55, c, 1.8); _hoop(a, 0.80, c, 1.6, PI / 2, PI / 2 + TAU * clampf(t.carry_t / Ties.CARRY, 0, 1))
		if pl.aim and pl.aim != t.carry:
			var q = pl.aim; var no: String = t.why_not(q)
			if no != "": _cross(q.p, 0.5, RD)
			else: _hoop(q.p, 0.95 + 0.08 * sin(time * 12), CY, 2.4); _dashes(a, q.p)
	_choke(time); _second(dt, time, pl); _bursts(dt, time); _done()
## a part that is loose can be tied: the same square mark as on everything else that is only for tying
func _grips(pl, t) -> void:
	if t.b == null: return
	for k in t.b.grips:
		if not marks_.has(k): var n := Node3D.new(); n.set_as_top_level(true); add_child(n); marks_[k] = [n, _mark(n)]
		var g = t.b.grips[k]; var q: Array = marks_[k]; q[0].visible = g.on; if g.on: q[0].position = Vector3(g.p.x, g.p.y, 2.2); q[0].scale = Vector3.ONE * 1.35; q[1].emission = CY if t.carry and pl.aim == g else Kit.LIGHT; q[1].emission_energy_multiplier = 1.7
## its engine while it winds up: a ring that closes as he hits it. Closed = it chokes
func _choke(time: float) -> void:
	var b = beast_b; if b == null or b.st != "tell_over": return
	var at := Vector2(b.x - b.face * 1.3, b.y + b.H); _hoop(at, 1.25 + 0.05 * sin(time * 20), Color(0.5, 0.5, 0.5), 2.0); _hoop(at, 1.25, GD, 4.5, PI / 2, PI / 2 + TAU * clampf(b.choke / b.N.choke, 0.03, 1))
var beast_b = null
## UNBOUND: a second thread runs beside his way, twisted round the first
func _second(dt: float, time: float, pl) -> void:
	loose_k = move_toward(loose_k, 1.0 if pl.free_t > 0 else 0.0, dt * 5); if loose_k <= 0: tail_.clear(); return
	if dt > 0: tail_.push_front(pl.p)
	if tail_.size() > 26: tail_.pop_back()
	if tail_.size() < 3: return
	for s in [-1.0, 1.0]:
		var pts := []; var n := tail_.size()
		for i in n: var d: Vector2 = tail_[maxi(0, i - 1)] - tail_[mini(n - 1, i + 1)]; var x := Vector2(-d.y, d.x).normalized() if d.length() > 0.02 else Vector2(0, 1); var u := i / float(n - 1); var p: Vector2 = tail_[i] + x * s * sin(u * 9.0 - time * 14.0) * (0.55 * (1 - u) + 0.1); pts.append(Vector3(p.x, p.y, 0.5 + 0.2 * s))
		var ends_soon: float = 1.0 if pl.free_t > 1.5 else 0.45; _draw(pts, (CY if s > 0 else GD) * ends_soon, 2.6 * loose_k)
## about to snap: single strands stand off it, so that it is a shape and not only a colour
func _fray(a: Vector2, b: Vector2, time: float) -> void:
	var e := (b - a).normalized(); var n := Vector2(-e.y, e.x); var l := a.distance_to(b)
	for i in 7: var u := (i + 0.5) / 7.0; var p := a + e * u * l; var s := 1.0 if i % 2 else -1.0; var q := p + e * 0.32 + n * s * (0.30 + 0.06 * sin(time * 40 + i)); _strip([Vector3(p.x, p.y, 0.5), Vector3(q.x, q.y, 0.5)], 1.7 * px, RD.lerp(Color.WHITE, 0.4), light)
## a tight one has a bar at each end
func _ends(l, c: Color) -> void:
	for q in [[l.a.p, l.b.p], [l.b.p, l.a.p]]:
		var e: Vector2 = (q[1] - q[0]).normalized(); var m: Vector2 = q[0] + e * 0.62; var s := Vector2(-e.y, e.x) * 0.24; _strip([Vector3(m.x - s.x, m.y - s.y, 0.6), Vector3(m.x + s.x, m.y + s.y, 0.6)], 2.6 * px, c, light)
## where the thread would run
func _dashes(a: Vector2, b: Vector2) -> void:
	var e := b - a; var l := e.length(); e = e.normalized(); var u := 0.6
	while u < l - 0.8: var x := a + e * u; var y := x + e * 0.35; _strip([Vector3(x.x, x.y, 0.4), Vector3(y.x, y.y, 0.4)], 1.4 * px, Color(CY.r, CY.g, CY.b, 0.6), light); u += 0.8
