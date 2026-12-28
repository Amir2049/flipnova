extends Node3D
# BACKSTAGE, from outside: counterweights with an open iron glove above them, painted clouds and waves on sliding boards, a winch and its lift, the floor of the stage that goes down, curtains. Only reads sim/stage.gd.
const Kit := preload("res://view/kit.gd"); const S := preload("res://sim/stage.gd")
var g; var place; var carts := []; var drums := []; var iron: Material; var brass: Material; var dark: Material; var cloth: Material; var wood: Material; var falls := {}; var was := {}
func build(w, p) -> void:
	place = p; g = w.stage; iron = p.metal(Color("3A454D"), {"rusty": 0.35, "worn": 0.9, "panel": 1.0, "local": true}); brass = p.metal(Color("9A6A2E"), {"rusty": 0.15, "worn": 0.8, "panel": 0.0, "metal": 0.7, "local": true}); dark = p.metal(Color("151C22"), {"rusty": 0.3, "worn": 0.6, "panel": 0.0}); wood = p.metal(Color("3E3226"), {"rusty": 0.1, "worn": 0.5, "panel": 0.55, "metal": 0.0, "rough": 0.85}); cloth = Kit.flat(Color("2A1018"), 0.95)
	for c in g.carts: carts.append(_cart(c))
	if g.hall: drums.append(_winch(g.hall)); for i in [1, 2]: _pull(g.plates[i])
	if not g.on: return
	for i in g.boards.size(): _scene(g.boards[i], i)
	for l in g.lifts: drums.append(_winch(l))
	for q in g.rails: _posts(q)
	_fall(w); _curtains(); _cloths()
func _n(at := Vector3.ZERO) -> Node3D: var n := Node3D.new(); add_child(n); n.position = at; return n
## the weight, the two ropes it hangs on, the glove above it, the rail over everything
func _cart(c) -> Dictionary:
	var n := _n(); var k := Kit.new(); var h: Vector2 = S.CART.half; var up: float = h.y + S.CART.ring
	k.add(k.box(h.x * 2, h.y * 2, 1.7, 0.12), Vector3.ZERO, iron); for y in [-0.5, 0.5]: k.add(k.box(h.x * 2 + 0.12, 0.16, 1.82), Vector3(0, y, 0), brass)
	for sx in [-0.8, 0.8]: k.bar(Vector3(sx, h.y, 0), Vector3(sx * 0.35, up + 3.4, -0.5), 0.05, dark, 5)
	k.add(k.box(1.9, 0.5, 0.9), Vector3(0, up + 3.6, -0.5), iron); for sx in [-0.7, 0.7]: k.add(k.rod(0.34, 0.3, 14), Vector3(sx, up + 4.0, -0.5), brass, Vector3(PI / 2, 0, 0))
	k.done(n); var lamp := Kit.lamp(Kit.LIGHT, 0.6); var eye := MeshInstance3D.new(); eye.mesh = k.box(0.5, 0.16, 0.1); eye.material_override = lamp; eye.position = Vector3(0, 0, 0.92); n.add_child(eye)
	var glove := Node3D.new(); n.add_child(glove); glove.position = Vector3(0, up, -0.12); var fingers := []
	for i in 4:      # four fingers round the ring: closed while it waits, open when it can be taken
		var f := Node3D.new(); glove.add_child(f); var a := PI / 4 + i * PI / 2; f.position = Vector3(cos(a), sin(a), 0) * 0.62; f.rotation.z = a - PI / 2; var z := Kit.new(); z.add(z.box(0.26, 0.55, 0.30, 0.06), Vector3(0, 0.12, 0), brass); z.add(z.box(0.20, 0.42, 0.26, 0.05), Vector3(0, 0.50, 0.16), iron, Vector3(0.5, 0, 0)); z.done(f, false); fingers.append(f)
	var r := Kit.new(); var y: float = c.p.y + up + 4.45; r.add(r.box(c.x1 - c.x0 + 5.0, 0.36, 0.5), Vector3((c.x0 + c.x1) / 2, y, -0.5), dark)
	for x in [c.x0 - 2.2, c.x1 + 2.2]: r.add(r.box(0.3, 0.9, 0.9), Vector3(x, y, -0.5), brass); r.bar(Vector3(x, y, -0.7), Vector3(x, y + 13, -1.6), 0.07, dark, 5)
	r.done(self, false); return {"c": c, "n": n, "lamp": lamp, "f": fingers, "open": 0.0, "lag": 0.0}
## what is painted on the boards: a cloud, a wave, a moon. Cut out of wood, seen from behind and in front
func _scene(b: Dictionary, i: int) -> void:
	var n := _n(); var l: float = b.s.r.size.x; var pts := PackedVector2Array()
	match i % 3:
		0: for q in [[-0.5, 0.0], [-0.52, 0.9], [-0.40, 1.5], [-0.24, 1.6], [-0.16, 2.5], [0.02, 3.0], [0.2, 2.6], [0.27, 1.9], [0.42, 1.8], [0.52, 1.0], [0.5, 0.0]]: pts.append(Vector2(q[0] * l, q[1]))
		1:
			for k in 25: var u := k / 24.0; pts.append(Vector2((u - 0.5) * l, 1.1 + 0.55 * absf(sin(u * PI * 3.0)) + 0.5 * sin(u * PI)))
			pts.append(Vector2(l / 2, 0)); pts.append(Vector2(-l / 2, 0))
		2:
			for k in 21: var a := PI * 0.15 + k / 20.0 * PI * 1.7; pts.append(Vector2(cos(a + PI / 2) * 1.7, 2.2 + sin(a + PI / 2) * 1.7))
			for k in 15: var a := PI * 1.75 - k / 14.0 * PI * 1.5; pts.append(Vector2(0.75 + cos(a + PI / 2) * 1.35, 2.35 + sin(a + PI / 2) * 1.35))
	var ids := Geometry2D.triangulate_polygon(pts); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in ids.size(): var v := pts[ids[j]]; st.set_normal(Vector3(0, 0, 1)); st.add_vertex(Vector3(v.x, v.y, 0))
	var m := MeshInstance3D.new(); m.mesh = st.commit(); var mat := Kit.flat([Color("5C7480"), Color("2F6272"), Color("8A7448")][i % 3], 0.95); mat.cull_mode = BaseMaterial3D.CULL_DISABLED; m.material_override = mat; m.position = Vector3(0, 0.15, -2.5); n.add_child(m)
	var k := Kit.new(); for j in pts.size(): var a := pts[j]; var c := pts[(j + 1) % pts.size()]; if a.distance_to(c) < l * 0.8: k.bar(Vector3(a.x, a.y + 0.15, -2.42), Vector3(c.x, c.y + 0.15, -2.42), 0.045, brass, 4)
	k.done(n, false); falls[b.s] = n
func _winch(l) -> Dictionary:
	var c: Vector2 = l.drum.get_center(); var n := _n(Vector3(c.x, c.y, -0.9)); var k := Kit.new(); var turn := Vector3(PI / 2, 0, 0)
	k.add(k.rod(0.72, 1.1, 20), Vector3.ZERO, wood, turn); for z in [-0.58, 0.58]: k.add(k.ring(0.62, 0.86, 22, 5), Vector3(0, 0, z), brass, turn)
	for i in 4: var a := i * PI / 2; k.bar(Vector3.ZERO + Vector3(0, 0, 0.75), Vector3(cos(a), sin(a), 0) * 1.05 + Vector3(0, 0, 0.75), 0.06, iron, 6); k.add(k.ball(0.11, 8), Vector3(cos(a) * 1.05, sin(a) * 1.05, 0.78), brass)
	k.done(n); var lamp := Kit.lamp(Kit.LIGHT, 1.2); var z := Kit.new(); var top: float = l.y1 + 6.0; var x: float = l.s.r.get_center().x
	for sz in [-1.0, 0.2]: z.beam(Vector3(c.x - 0.8, l.drum.position.y, sz - 0.9), Vector3(c.x, c.y + 0.1, sz - 0.9), 0.16, dark); z.beam(Vector3(c.x + 0.8, l.drum.position.y, sz - 0.9), Vector3(c.x, c.y + 0.1, sz - 0.9), 0.16, dark)
	z.bar(Vector3(c.x, c.y + 0.7, -0.9), Vector3(c.x + 0.6, top, -2.0), 0.05, brass, 5); z.bar(Vector3(c.x + 0.6, top, -2.0), Vector3(x, top, -2.0), 0.05, brass, 5); for px in [c.x + 0.6, x]: z.add(z.ring(0.34, 0.52, 18, 5), Vector3(px, top - 0.2, -2.0), iron, turn)
	z.add(z.box(0.5, 0.2, 0.12), Vector3(c.x, c.y + 1.35, -0.2), lamp); z.done(self, false); var w := MeshInstance3D.new(); w.mesh = k.rod(0.05, 1.0, 5); w.material_override = brass; add_child(w); return {"l": l, "n": n, "lamp": lamp, "rope": w, "top": top}
## the scenery he pulls up in his own hall: a painted moon and a painted wave over the two middle plates, chevrons that light up before they move
var warn: StandardMaterial3D
func _pull(s) -> void:
	if warn == null: warn = Kit.lamp(Kit.LIGHT, 0.0)
	var n := _n(); var k := Kit.new(); for i in 3: for sx in [-1.0, 1.0]: k.add(k.box(0.75, 0.13, 0.08), Vector3(sx * 0.28, -0.75 - i * 0.42, 1.0), warn, Vector3(0, 0, -sx * 0.7))
	for x in [-1.8, 1.8]: k.bar(Vector3(x, 0, -1.9), Vector3(x, 24, -1.9), 0.06, brass, 5)
	k.done(n, false); falls[s] = n
func _posts(q: Array) -> void:
	var k := Kit.new(); for a in q: k.add(k.box(0.5, 0.5, 0.5, 0.08), Vector3(a.p.x, a.p.y, -0.2), brass); k.beam(Vector3(a.p.x, a.p.y, -0.8), Vector3(a.p.x, a.p.y + 16, -1.2), 0.18, dark)
	k.done(self, false)
## the stage itself: planks, a row of footlights, four chains; under it the pit
func _fall(w) -> void:
	var r: Rect2 = g.fall.s.r; var n := _n(); falls[g.fall.s] = n; var k := Kit.new(); k.add(k.box(r.size.x, 0.5, 4.6), Vector3(0, -0.05, -0.8), wood); k.add(k.box(r.size.x + 0.1, 0.22, 0.2), Vector3(0, 0.02, 1.55), brass)
	var lamp := Kit.lamp(Kit.LIGHT, 1.5); for i in 9: k.add(k.ball(0.13, 8), Vector3((i - 4) * 2.1, 0.12, 1.62), lamp)
	for x in [-9.4, 9.4]: for z in [-2.6]: k.bar(Vector3(x, 0, z), Vector3(x, 34, z), 0.07, dark, 5)
	k.done(n); var b := Kit.new(); var wl: Rect2 = g.wall.r; b.add(b.box(wl.size.x, wl.size.y, 5.0), Vector3(wl.get_center().x, wl.get_center().y, -1.2), wood); b.done(self, false)
	for x in [S.X0 + 283.0, S.X0 + 305.0]: _drape(x, 44.0, 26.0, 3.4, -4.4)
func _curtains() -> void: for q in [[2.0, 24.0, 20.0, 6.0], [19.0, 26.0, 15.0, 5.0], [84.0, 30.0, 21.0, 5.0], [156.0, 34.0, 19.0, 6.0], [229.0, 28.0, 24.0, 5.0]]: _drape(S.X0 + q[0], q[1], q[2], q[3], -5.2)
func _hill(l: Array, u: float) -> float: return l[1] + l[2] * (sin(u * l[3] * 2.3) + 0.5 * sin(u * l[3] * 5.1 + 1.0))
## THE BACK CLOTHS: a night painted on canvas, far behind. Hills, a moon, a town cut out of wood, each layer a little lighter than the one behind it, none as bright as the thread
func _cloths() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var rng := RandomNumberGenerator.new(); rng.seed = 11; var x0 := S.X0 - 6.0; var x1 := S.X0 + S.SHIFT - 2.0
	var tri := func(a: Vector3, b: Vector3, c: Vector3, ca: Color, cb: Color, cc: Color) -> void: for q in [[a, ca], [b, cb], [c, cc]]: st.set_color(q[1]); st.add_vertex(q[0])
	var n := 46; for i in n:      # the sky: folds of light and dark, warm low down where the lamps of the stage would be
		var a := lerpf(x0 - 14, x1 + 14, i / float(n)); var b := lerpf(x0 - 14, x1 + 14, (i + 1) / float(n)); var k := 0.86 + 0.14 * sin(i * 1.9); var top := Color(0.022, 0.050, 0.085) * k; var midc := Color(0.070, 0.165, 0.225) * k; var low := Color(0.20, 0.215, 0.215) * k; for q in [[52.0, 18.0, top, midc], [18.0, -14.0, midc, low]]: tri.call(Vector3(a, q[0], -26), Vector3(b, q[0], -26), Vector3(b, q[1], -26), q[2], q[2], q[3]); tri.call(Vector3(a, q[0], -26), Vector3(b, q[1], -26), Vector3(a, q[1], -26), q[2], q[3], q[3])
	for q in [[54.0, 22.0, 3.4], [200.0, 24.0, 4.2], [262.0, 30.0, 2.6]]: for i in 28: var a := i * TAU / 28; var b := (i + 1) * TAU / 28; var c := Color(0.34, 0.39, 0.39); var o := Vector3(S.X0 + q[0], q[1], -25.5); tri.call(o, o + Vector3(cos(a), sin(a), 0) * q[2], o + Vector3(cos(b), sin(b), 0) * q[2], c, c * 0.86, c * 0.86)
	for l in [[-24.0, 11.0, 4.5, 0.045, Color(0.050, 0.120, 0.165)], [-20.0, 7.0, 3.6, 0.075, Color(0.034, 0.085, 0.120)]]:      # hills
		var x := x0 - 10; while x < x1 + 10: var a := Vector3(x, _hill(l, x), l[0]); var b := Vector3(x + 3, _hill(l, x + 3), l[0]); var c: Color = l[4]; tri.call(a, b, Vector3(x + 3, -16, l[0]), c * 1.5, c * 1.5, c); tri.call(a, Vector3(x + 3, -16, l[0]), Vector3(x, -16, l[0]), c * 1.5, c, c); x += 3
	var u := 0.0; while u < S.SHIFT - 20:      # houses
		var wd := 3.0 + rng.randf() * 4.0; var h := 9.0 + rng.randf() * 7.0; var c := Color(0.022, 0.050, 0.072); var x := S.X0 + u; var z := -17.0; tri.call(Vector3(x, h, z), Vector3(x + wd, h, z), Vector3(x + wd, -16, z), c, c, c); tri.call(Vector3(x, h, z), Vector3(x + wd, -16, z), Vector3(x, -16, z), c, c, c); tri.call(Vector3(x - 0.3, h, z), Vector3(x + wd / 2, h + 2.2, z), Vector3(x + wd + 0.3, h, z), c, c, c)
		for j in 2: if rng.randf() < 0.6: var wx := x + 0.7 + j * wd * 0.45; var wy := h - 2.0 - rng.randf() * 2.0; var g2 := Color(0.34, 0.20, 0.08); tri.call(Vector3(wx, wy, z + 0.05), Vector3(wx + 0.6, wy, z + 0.05), Vector3(wx + 0.6, wy - 0.9, z + 0.05), g2, g2, g2); tri.call(Vector3(wx, wy, z + 0.05), Vector3(wx + 0.6, wy - 0.9, z + 0.05), Vector3(wx, wy - 0.9, z + 0.05), g2, g2, g2)
		u += wd + (0.4 if rng.randf() < 0.6 else 9.0)
	var m := MeshInstance3D.new(); m.mesh = st.commit(); var mat := StandardMaterial3D.new(); mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mat.vertex_color_use_as_albedo = true; mat.cull_mode = BaseMaterial3D.CULL_DISABLED; mat.disable_fog = true; m.material_override = mat; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m)
## cloth in folds, dark, behind everything that moves: it says where we are and never shines
func _drape(x: float, top: float, tall: float, wide: float, z: float) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var n := 40; var rows := 6; var P := func(i: int, j: int) -> Vector3: var u := i / float(n); var v := j / float(rows); return Vector3(x + (u - 0.5) * wide * (1.0 - 0.18 * sin(v * PI)), top - v * tall, z + 0.34 * sin(u * TAU * 6.0) * (0.6 + 0.4 * v))
	for i in n: for j in rows:
		var a: Vector3 = P.call(i, j); var b: Vector3 = P.call(i + 1, j); var c: Vector3 = P.call(i + 1, j + 1); var d: Vector3 = P.call(i, j + 1); var no := (d - a).cross(b - a).normalized(); if no.z < 0: no = -no
		for q in [a, b, c, a, c, d]: st.set_normal(no); st.add_vertex(q)
	var m := MeshInstance3D.new(); m.mesh = st.commit(); cloth.cull_mode = BaseMaterial3D.CULL_DISABLED; m.material_override = cloth; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m)
func tick(dt: float, time: float, pl) -> void:
	for q in carts:
		var c = q.c; q.n.visible = absf(c.p.x - pl.p.x) < 40; if not q.n.visible: continue
		var u: float = c.t / S.CART.tell if c.st == "tell" else 0.0; var e := 1 - exp(-14 * dt); var held: bool = pl.a == c.an; q.open = lerpf(q.open, 0.0 if held else 1.0 if c.an.wrist else 0.25, e); q.lag = lerpf(q.lag, -c.v * 0.012 + (0.05 if held else 0.0) * sin(time * 14.0), 1 - exp(-9 * dt)); q.n.position = Vector3(c.p.x + 0.05 * sin(time * 70.0) * u, c.p.y, 0); q.n.rotation.z = q.lag
		for f in q.f: f.rotation.x = lerpf(0.85, -0.55, q.open)
		q.lamp.emission = Kit.CYAN if c.an.wrist else Kit.LIGHT; q.lamp.emission_energy_multiplier = 0.4 + 1.6 * float(c.an.wrist) + 0.8 * u * sin(time * 40.0)
	for s in falls: var r: Rect2 = s.r; falls[s].position = Vector3(r.get_center().x, r.end.y, 0); falls[s].visible = absf(r.get_center().x - pl.p.x) < 50
	if warn: var u: float = 1.0 if g.hall.st in ["tell", "up"] else 0.0; warn.emission_energy_multiplier = u * (0.7 + 0.6 * sin(time * 16.0)) + 0.16 * (1.0 - u)
	for q in drums:
		var l = q.l; if l == g.hall: q.lamp.emission = Kit.CYAN; q.lamp.emission_energy_multiplier = 1.8 if l.st in ["tell", "up", "high"] else 0.2; q.n.rotation.z = -l.turn * 0.9; q.rope.visible = false; continue
		q.n.rotation.z = -l.turn * 0.9 + (0.25 * sin(time * 50.0) if l.hurt_t > 0 else 0.0); q.lamp.emission = Kit.CYAN if l.ours else Kit.LIGHT; q.lamp.emission_energy_multiplier = 1.8 if l.ours else 1.0
		var y: float = l.s.r.end.y; var h: float = q.top - y; q.rope.position = Vector3(l.s.r.get_center().x, y + h / 2, -2.0); q.rope.scale = Vector3(1, h, 1)
