extends RefCounted
# WHAT THE JOURNEY LOOKS LIKE: roofs under the moon, the train and the land that goes by, the factory, the furnace. Built into `place` with its tools; reads the rules (sim/journey.gd), never writes to them.
const Kit := preload("res://view/kit.gd")
const Boss := preload("res://sim/boss.gd")
var place; var w; var j; var kit
var gone_n := Node3D.new(); var next_n := Node3D.new()      # the land behind the train and the land before it
var run := Node3D.new(); var far := Node3D.new(); var cars := []; var arms := []; var presses := []; var cogs := []; var fire_n: Node3D; var glow_l := OmniLight3D.new()
var old := []; var beast := Boss.new(); var fall := 0.0; var seen_t := -1.0; var works: MeshInstance3D; var smoke := 0.0
var iron: Material; var dark: Material; var red: StandardMaterial3D; var hot: StandardMaterial3D; var rust: Material

func mine(s) -> bool: return s.kind == "car" or j.wheels.any(func(k): return s in k.plates)
func setup(p) -> void:
	place = p; w = p.w; j = w.j; kit = p.kit; for n in [gone_n, next_n, run, far]: p.add_child(n)
	iron = p.metal(Color("34424B"), {"rusty": 0.35, "worn": 0.6, "panel": 1.6, "local": true}); dark = p.metal(Color("171D23"), {"rusty": 0.3, "worn": 0.5, "panel": 0.0, "local": true}); rust = p.metal(Color("35241D"), {"rusty": 0.45, "worn": 0.7, "panel": 1.8, "local": true}); red = Kit.lamp(Kit.DANGER, 0.75); red.albedo_color = Color(0.5, 0.04, 0.03); hot = Kit.lamp(Color("E88A42"), 0.9)
	_roofs(); _bridge(); _train(); _signals(); _works(); _furnace(); _posts()
func _node(at: Vector3, into: Node3D = null) -> Node3D: var n := Node3D.new(); n.position = at; (into if into else place).add_child(n); return n

## a lamp at every place he starts again from: dark, until he has passed it
var lit := 0; var posts := []
func _posts() -> void:
	for i in range(1, w.hall()):
		var c: Vector2 = w.checks[i]; if c.x > -188 and c.x < -48: continue      # none on the train: the wagons fall
		var n := _node(Vector3(c.x, c.y, -2.1)); var k := Kit.new(); var bulb := Kit.lamp(Color("FFD29A"), 0.1); k.add(k.rod(0.07, 2.2, 8), Vector3(0, 1.1, 0), iron); k.add(k.box(0.5, 0.12, 0.5), Vector3(0, 0.06, 0), dark); k.add(k.box(0.46, 0.1, 0.46), Vector3(0, 2.72, 0), dark); k.add(k.box(0.3, 0.42, 0.3), Vector3(0, 2.44, 0), bulb); k.done(n, false)
		var g: MeshInstance3D = place.glow(Color(1.0, 0.72, 0.42), 0.45, 0, Vector2(4.2, 4.2), Vector3.ZERO); g.reparent(n); g.position = Vector3(0, 2.44, 0.3); g.visible = false; posts.append([i, bulb, g])
# ------------------------------------------------------------------ the roofs
func _roofs() -> void:
	var r: RandomNumberGenerator = place.rng; var wall := Kit.flat(Color("17191D"), 1.0); var wall2 := Kit.flat(Color("101318"), 1.0); var trim := Kit.flat(Color("2B2F35"), 1.0); var lit := Kit.lamp(Color("E88A42"), 0.62); var cold := Kit.lamp(Color("536875"), 0.45); old = [wall, wall2, trim, lit, cold]
	for q in [[-13.0, 8.0, 0.0, wall], [-23.0, 11.0, 2.5, wall2], [-34.0, 14.0, 6.0, wall2]]:      # three rows of houses, each further, higher and darker
		var x := -690.0
		while x < -215.0:
			var l: float = q[1] * (0.7 + r.randf() * 0.7); var top: float = -47.5 + q[2] + r.randf() * 5.0 + (-7.0 if x > -300 else 0.0); var z: float = q[0] - r.randf() * 3; kit.add(kit.box(l, 34, 7, 0.0), Vector3(x + l / 2, top - 17, z), q[3]); kit.add(kit.box(l + 0.3, 0.45, 7.3, 0.0), Vector3(x + l / 2, top + 0.1, z), trim); kit.add(kit.box(l + 0.1, 0.16, 7.2, 0.0), Vector3(x + l / 2, top - 3.4, z), trim)
			match r.randi() % 5:
				0: kit.add(kit.box(1.1, 3.2, 1.1, 0.0), Vector3(x + l * 0.3, top + 1.4, z), q[3]); kit.add(kit.box(1.5, 0.3, 1.5, 0.0), Vector3(x + l * 0.3, top + 3.0, z), q[3])
				1: kit.add(kit.rod(1.5, 2.6, 12), Vector3(x + l * 0.6, top + 2.6, z), q[3]); kit.add(kit.rod(1.7, 1.0, 12, 0.1), Vector3(x + l * 0.6, top + 4.4, z), q[3]); for sx in [-1.1, 1.1]: kit.add(kit.box(0.16, 1.6, 0.16, 0.0), Vector3(x + l * 0.6 + sx, top + 0.7, z + 0.6), q[3])
				2: kit.add(kit.box(l * 0.9, 0.2, 5.0, 0.0), Vector3(x + l / 2, top + 1.3, z), q[3], Vector3(0, 0, 0.30)); kit.add(kit.box(0.2, 3.6, 0.2, 0.0), Vector3(x + l * 0.8, top + 2, z), q[3])
				3: kit.add(kit.box(0.12, 5.0, 0.12, 0.0), Vector3(x + l * 0.5, top + 2.4, z), q[3]); for h in [3.2, 4.2]: kit.add(kit.box(1.6, 0.08, 0.08, 0.0), Vector3(x + l * 0.5, top + h, z), q[3])
			for i in int(l / 1.7): for k in 4: if r.randf() < 0.20: kit.add(kit.box(0.62, 0.95, 0.05, 0.0), Vector3(x + 1.0 + i * 1.7, top - 1.8 - k * 2.1, z + 3.53), lit if r.randf() < 0.7 else cold)
			x += l + r.randf() * (2.0 if q[0] < -20 else 7.0)
	for s in w.solids:      # the houses he runs on: windows in the wall under the edge, chimneys behind the rail
		var b: Rect2 = s.r; if b.end.x > -235 or b.end.y < -47 or b.size.x < 6 or b.end.y > -20: continue
		var lo := b.position.y - 26.0; kit.add(kit.box(b.size.x - 0.8, 26, 4.6, 0.0), Vector3(b.get_center().x, lo + 13, -1.6), wall)
		var x := b.position.x + 1.4
		while x < b.end.x - 1.0:
			if r.randf() < 0.34: kit.add(kit.box(0.7, 1.1, 0.06, 0.0), Vector3(x, b.end.y - 5.4 - 2.6 * (r.randi() % 2), 1.55), lit)
			x += 1.9
		x = b.position.x + 2.5 + r.randf() * 3
		while x < b.end.x - 2: _chimney(Vector3(x, b.end.y, -5.6), 2.4 + r.randf() * 2.4); x += 8 + r.randf() * 9
func _chimney(at: Vector3, h: float) -> void:
	kit.add(kit.box(1.5, h, 1.3), at + Vector3(0, h / 2, 0), rust); kit.add(kit.box(1.8, 0.3, 1.6), at + Vector3(0, h, 0), dark); for sx in [-0.35, 0.35]: kit.add(kit.rod(0.2, 0.7, 8), at + Vector3(sx, h + 0.4, 0), dark)
	if place.vents.size() < 40: place.vents.append(at + Vector3(0.35, h + 0.8, 0))
# ------------------------------------------------------------------ the bridge and the train
const PER := 24.0; const PER2 := 72.0
func _bridge() -> void:
	var steel := place.metal(Color("6F7F88"), {"rusty": 0.1, "panel": 0.0, "metal": 0.7}) as Material
	var y: float = j.TOP - 3.0; var k := Kit.new(); var stone := Kit.flat(Color("121B23"), 0.95); var bulb := Kit.lamp(Color("FFD29A"), 1.0)
	k.add(k.box(PER * 11, 0.5, 6.4, 0.0), Vector3(-134, y - 0.55, -1.2), dark); for z in [-3.0, 0.4]: k.add(k.box(PER * 11, 0.22, 0.2, 0.0), Vector3(-134, y - 0.12, z), steel)
	k.add(k.box(PER * 11, 0.5, 5.6, 0.0), Vector3(-134, y - 0.55, -10.0), dark); for z in [-11.7, -8.3]: k.add(k.box(PER * 11, 0.22, 0.2, 0.0), Vector3(-134, y - 0.12, z), steel)      # the rails beside: the beast runs on them
	for i in 11:
		var x := -134.0 + (i - 5.5) * PER; for q in 8: k.add(k.box(0.7, 0.2, 5.2, 0.0), Vector3(x + q * 3.0, y - 0.24, -1.3), dark)
		k.add(k.box(1.6, 26, 5.0, 0.0), Vector3(x, y - 14, -1.4), stone); k.beam(Vector3(x, y - 1, -4.6), Vector3(x + PER / 2, y - 7, -4.6), 0.5, dark); k.beam(Vector3(x + PER, y - 1, -4.6), Vector3(x + PER / 2, y - 7, -4.6), 0.5, dark)
		k.add(k.box(0.7, 15, 0.7), Vector3(x, y + 7, -6.4), iron); k.beam(Vector3(x, y + 14, -6.4), Vector3(x + PER / 2, y + 9, -6.4), 0.34, iron); k.beam(Vector3(x + PER, y + 14, -6.4), Vector3(x + PER / 2, y + 9, -6.4), 0.34, iron); k.add(k.box(0.5, 0.35, 0.3), Vector3(x, y + 6.0, -6.0), bulb)
	k.add(k.box(PER * 11, 0.5, 0.6, 0.0), Vector3(-134, y + 14, -6.4), iron); k.done(run, false)
	var r: RandomNumberGenerator = place.rng; var f := Kit.flat(Color("121419"), 1.0); var trim := Kit.flat(Color("24282E"), 1.0); var lit := Kit.lamp(Color("E88A42"), 0.5); var shapes := []
	for i in 6: shapes.append([i * 12.0 + r.randf() * 4, 7 + r.randf() * 5, 5 + r.randf() * 12, r.randf()])
	for c in 5: for s in shapes:
		var x: float = -134 + (c - 2.5) * PER2 + s[0]; k.add(k.box(s[1], 40, 6, 0.0), Vector3(x, y - 24 + s[2], -26), f); k.add(k.box(s[1] + 0.4, 0.5, 6.4, 0.0), Vector3(x, y - 4 + s[2], -26), trim); k.add(k.box(s[1] + 0.1, 0.18, 6.2, 0.0), Vector3(x, y - 9 + s[2], -26), trim); if s[3] > 0.5: k.add(k.rod(0.9, 14, 10, 0.6), Vector3(x, y - 4 + s[2] + 5, -26), f)
		for i in 4: for q in 3: if (i * 5 + q * 3 + int(s[0] * 7)) % 4 == 0: k.add(k.box(0.6, 0.95, 0.05, 0.0), Vector3(x + (i - 1.5) * s[1] * 0.22, y - 6.4 + s[2] - q * 2.1 - (2.4 if q == 2 else 0.0), -22.95), lit)
	k.done(far, false)
func _train() -> void:
	var y: float = j.TOP; var brass := place.metal(Color("8A5A2C"), {"rusty": 0.2, "worn": 0.8, "panel": 0.0, "metal": 0.6, "local": true}) as Material
	for i in j.CARS.size():
		var c: Array = j.CARS[i]; var l: float = c[1] - c[0]; var n := _node(Vector3((c[0] + c[1]) / 2, y, 0)); var k := Kit.new(); var col: Material = [iron, rust, iron, rust, dark, iron, dark][i]
		k.add(k.box(l, 0.3, 5.4), Vector3(0, -0.15, -1.3), dark); k.add(k.box(l - 0.5, 1.75, 4.8), Vector3(0, -1.15, -1.3), col); k.add(k.box(l, 0.12, 0.08), Vector3(0, -0.06, 1.44), Kit.lamp(Color("FFD29A"), 0.55)); k.add(k.box(l + 0.6, 0.3, 3.6), Vector3(0, -2.15, -1.3), dark)
		var x := -l / 2 + 1.2
		while x < l / 2 - 0.5: k.add(k.box(0.16, 1.7, 0.14), Vector3(x, -1.15, 1.16), dark); x += 2.1
		for sx in [-1.0, 1.0]: for d in [1.7, 3.5]: var at := Vector3(sx * (l / 2 - d), -2.45, 0.5); k.add(k.rod(0.55, 0.3, 18), at, dark, Vector3(PI / 2, 0, 0)); k.add(k.ring(0.34, 0.5, 18, 4), at + Vector3(0, 0, 0.15), brass, Vector3(PI / 2, 0, 0))
		if i == 4: k.bar(Vector3(-l / 2 + 1.4, 0, -2.4), Vector3(-l / 2 + 1.4, 11.2, -2.4), 0.22, iron, 8); k.beam(Vector3(-l / 2 + 2.6, 10.8, -2.4), Vector3(-107 - (c[0] + c[1]) / 2 - 0.5, 10.8, -2.4), 0.32, iron); k.bar(Vector3(-l / 2 + 1.4, 8.0, -2.4), Vector3(-107 - (c[0] + c[1]) / 2 + 1.5, 10.8, -2.4), 0.12, iron); k.bar(Vector3(-107 - (c[0] + c[1]) / 2, 10.8, -2.4), Vector3(-107 - (c[0] + c[1]) / 2, 9.4, -0.2), 0.06, dark)      # the crane his ring hangs from
		if i == 6: k.add(k.rod(1.5, 9.0, 24), Vector3(0.4, 1.5, -4.4), dark, Vector3(0, 0, PI / 2)); for q in [-3.4, -0.6, 2.2, 4.4]: k.add(k.ring(1.46, 1.66, 26, 4), Vector3(q, 1.5, -4.4), brass, Vector3(0, 0, PI / 2)); k.add(k.rod(0.5, 2.6, 14, 0.75), Vector3(3.6, 3.6, -4.4), dark); k.add(k.ball(0.75, 14), Vector3(0.4, 3.0, -4.4), brass); k.add(k.rod(0.55, 0.5, 16), Vector3(5.6, 1.5, -4.0), Kit.lamp(Color("FFD29A"), 2.0), Vector3(0, 0, PI / 2))
		k.done(n); cars.append({"n": n, "v": 0.0, "x": n.position.x})
func _signals() -> void:
	for kind in ["low", "high"]: for i in 3:
		var n := _node(Vector3(0, j.TOP, 0)); var k := Kit.new(); var h: Array = j.LOW if kind == "low" else j.HIGH; var stripe := Kit.flat(Color("D8CDB8"), 0.6)
		if kind == "low":
			k.bar(Vector3(0, -3.2, -5.4), Vector3(0, 1.6, -5.4), 0.22, iron, 8); k.add(k.box(0.42, 0.5, 7.0), Vector3(0, h[1] - 0.28, -1.8), stripe); for q in 5: k.add(k.box(0.46, 0.52, 0.65), Vector3(0, h[1] - 0.28, -4.6 + q * 1.35), red)
			k.add(k.ball(0.30, 12), Vector3(0, h[1] - 0.28, 1.75), red)
		else:
			k.bar(Vector3(0, -3.2, -5.4), Vector3(0, 6.0, -5.4), 0.26, iron, 8); k.add(k.box(0.42, 0.6, 7.0), Vector3(0, h[0] + 0.30, -1.8), stripe); for q in 5: k.add(k.box(0.46, 0.62, 0.65), Vector3(0, h[0] + 0.30, -4.6 + q * 1.35), red)
			for z in [-4.6, -1.6, 1.4]: k.bar(Vector3(0, h[0] + 0.4, z), Vector3(0, 5.6, z), 0.10, iron)
			k.add(k.box(0.5, 0.5, 7.4), Vector3(0, 5.6, -1.8), iron); k.add(k.ball(0.34, 12), Vector3(0, h[0] + 0.3, 1.75), red)
		k.done(n, false); var g: MeshInstance3D = place.glow(Kit.DANGER, 0.55, 0, Vector2(3.6, 3.6), Vector3.ZERO); g.reparent(n); g.position = Vector3(0, h[0 if kind == "high" else 1], 1.9); n.visible = false; arms.append([n, kind])

# ------------------------------------------------------------------ the factory and the furnace
func _works() -> void:
	var y: float = j.TOP; var q := QuadMesh.new(); q.size = Vector2(134, 60); works = MeshInstance3D.new(); works.mesh = q; works.position = Vector3(42, y + 24, -36); works.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var m := ShaderMaterial.new(); m.shader = preload("res://shaders/plate.gdshader")
	m.set_shader_parameter("cold", load("res://models/hall_cold.webp")); m.set_shader_parameter("warm", load("res://models/hall_warm.webp")); m.set_shader_parameter("grain", place.grain); m.set_shader_parameter("cold_k", Vector3(0.30, 0.34, 0.40)); m.set_shader_parameter("warm_k", Vector3(0.46, 0.36, 0.28)); m.set_shader_parameter("edge", 0.0); works.material_override = m; place.add_child(works)
	var stone := place.metal(Color("0F151B"), {"rusty": 0.12, "worn": 0.4, "panel": 3.0, "rough": 0.9, "metal": 0.0}) as Material; var sash := Kit.lamp(Color("E88A42"), 0.55)      # the gate house: he sees that he goes in
	kit.add(kit.box(5.0, 34, 7.0, 0.1), Vector3(-10.5, y + 25.5, -5.0), stone); kit.add(kit.box(3.4, 9.0, 1.6, 0.1), Vector3(-10.5, y + 4.5, -8.0), stone); kit.add(kit.box(5.6, 0.7, 7.6), Vector3(-10.5, y + 8.7, -5.0), iron); for z in [-1.2]: kit.add(kit.box(4.4, 0.16, 0.12), Vector3(-10.5, y + 8.7, z), Kit.lamp(Color("E88A42"), 1.2))
	var back := place.metal(Color("34424B"), {"rusty": 0.35, "worn": 0.5, "panel": 2.6}) as Material; var back2 := place.metal(Color("0F151B"), {"rusty": 0.12, "worn": 0.4, "panel": 3.0, "rough": 0.9, "metal": 0.0}) as Material; old += [back, back2]
	for hs in [[-27.0, 15.0, 46.0], [-38.0, 9.0, 30.0]]: kit.add(kit.box(hs[1], hs[2], 7.0, 0.1), Vector3(hs[0], y - 6 + hs[2] / 2, -31.0), back2); kit.add(kit.box(hs[1] + 0.8, 0.7, 7.6), Vector3(hs[0], y - 6 + hs[2], -31.0), back); for i in 4: for h in 5: if (i * 3 + h * 5) % 7 < 3 and h * 5.0 < hs[2] - 14: kit.add(kit.box(1.0, 2.2, 0.06, 0.0), Vector3(hs[0] + (i - 1.5) * hs[1] * 0.22, y + 5 + h * 5.0, -27.4), sash)
	kit.add(kit.box(100, 0.9, 3.0), Vector3(40, y + 31.0, -7.0), back); for i in 8: kit.add(kit.box(0.8, 31, 0.8), Vector3(-4 + i * 12.6, y + 15.5, -9.5), back)
	for p in j.presses:
		var cx: float = (p.x0 + p.x1) / 2; var l: float = p.x1 - p.x0; var n := _node(Vector3(cx, p.y, 0)); var k := Kit.new(); var lamp := Kit.lamp(Color("E88A42"), 0.8)
		k.add(k.box(l, 2.6, 5.2), Vector3(0, 1.7, -1.3), rust); k.add(k.box(l + 0.3, 0.42, 5.4), Vector3(0, 0.21, -1.3), dark); k.add(k.box(l, 0.14, 0.1), Vector3(0, 0.45, 1.40), lamp); k.add(k.rod(0.8, 14.0, 16), Vector3(0, 10.0, -1.6), place.brass); for i in 3: k.add(k.box(0.2, 2.2, 0.12), Vector3((i - 1) * l * 0.3, 1.8, 1.36), dark)
		k.done(n)
		for sx in [-1.0, 1.0]: kit.add(kit.box(0.5, 14, 0.7), Vector3(cx + sx * (l / 2 + 0.45), p.y + 7, -4.3), iron)
		kit.add(kit.box(l + 1.8, 1.2, 2.2), Vector3(cx, p.y + 13.6, -2.6), iron); var i := 0; while i * 0.7 < l: kit.add(kit.box(0.36, 0.05, 0.9), Vector3(p.x0 + 0.2 + i * 0.7, p.y + 0.02, 1.0), hot); i += 1      # where it comes down is painted on the floor
		var g: MeshInstance3D = place.glow(Kit.DANGER, 0.0, 0, Vector2(l * 1.8, 3.4), Vector3(cx, p.y + 0.6, 1.7)); presses.append({"n": n, "lamp": lamp, "g": g})
	for wh in j.wheels:
		var c: Node3D = place._cog(Vector3(wh.c.x, wh.c.y, -3.4), wh.r - 1.3, 22, place.brass); var k := Kit.new(); for i in wh.plates.size(): var a: float = i * TAU / wh.plates.size(); k.beam(Vector3.ZERO, Vector3(cos(a), sin(a), 0) * wh.r, 0.26, iron)
		k.done(c, false); kit.add(kit.box(0.7, 40, 0.9), Vector3(wh.c.x, wh.c.y - 20.4, -5.2), dark); var ps := []
		for s in wh.plates: var n := _node(Vector3.ZERO); k.add(k.box(j.PLATE * 2, 0.34, 4.2), Vector3(0, 0.03, -1.1), iron); k.add(k.box(j.PLATE * 2, 0.09, 0.06), Vector3(0, 0.13, 1.03), Kit.lamp(Color("FFD29A"), 1.3)); k.add(k.box(0.5, 0.7, 0.5), Vector3(0, -0.4, -2.8), dark); k.done(n); ps.append(n)
		cogs.append([c, ps])
func _furnace() -> void:
	var ports := Kit.lamp(Color(1.0, 0.36, 0.10), 0.5)
	var brick := place.metal(Color("2A1613"), {"rusty": 0.1, "worn": 0.5, "panel": 1.4, "rough": 0.9, "metal": 0.0}) as Material; old.append(brick); kit.add(kit.box(18, 62, 1.0, 0.0), Vector3(96, -8, -5.4), brick)
	for i in 9: kit.add(kit.box(16.4, 0.5, 0.7), Vector3(96, -34 + i * 6.4, -4.7), dark); if i % 2: for x in [91.0, 101.0]: kit.add(kit.rod(0.8, 0.3, 18), Vector3(x, -31 + i * 6.4, -4.8), ports, Vector3(PI / 2, 0, 0)); kit.add(kit.ring(0.78, 1.05, 20), Vector3(x, -31 + i * 6.4, -4.7), iron, Vector3(PI / 2, 0, 0))
	fire_n = _node(Vector3(96, j.fire.y, 0)); for i in 9: var f: Node3D = place._fire(); f.reparent(fire_n); f.position = Vector3(-7.4 + i * 1.85, -0.5, 0.5 - (i % 2) * 1.4); f.scale = Vector3(1.0 if i % 2 else -1.0, 1.5 + 0.4 * (i % 3), 1)
	var q := QuadMesh.new(); q.size = Vector2(16, 40); var m := MeshInstance3D.new(); m.mesh = q; var c := StandardMaterial3D.new(); c.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; c.disable_fog = true; c.albedo_color = Color(0.62, 0.10, 0.03); m.material_override = c; m.position = Vector3(0, -20.0, -0.6); fire_n.add_child(m)
	var g: MeshInstance3D = place.glow(Color(1.0, 0.34, 0.10), 0.5, 0, Vector2(26, 15), Vector3.ZERO); g.reparent(fire_n); g.position = Vector3(0, 1.0, 1.0); glow_l.omni_range = 15; glow_l.light_color = Color(1.0, 0.42, 0.16); glow_l.light_energy = 2.6; glow_l.light_specular = 0.2; glow_l.position = Vector3(0, 2.0, 2.5); fire_n.add_child(glow_l)

## everything built so far goes to the land it stands on: what the train leaves, and what it comes to
func split() -> void:
	for n in place.get_children():
		if n in [gone_n, next_n, run, far, works, place.town, place.plate_n, place.foot, fire_n] or not n is VisualInstance3D and not n.get_child_count() or n is Light3D or n is WorldEnvironment: continue
		if cars.any(func(c): return c.n == n) or arms.any(func(a): return a[0] == n) or place.anchors.any(func(a): return a.n == n) or place.movers.values().has(n) or cogs.any(func(c): return n in c[1]): continue
		var x: float = n.get_meta("x") if n.has_meta("x") else n.position.x
		if x < -186.0: n.reparent(gone_n, false)
		elif x > -56.0: n.reparent(next_n, false)
func tick(dt: float, time: float, me: Vector2) -> void:
	var o: Vector2 = j.off(); var g: float = j.gone(maxf(0, j.t)); var here := me.x > -300 and me.x < 10
	gone_n.position.x = o.x; gone_n.visible = o.x > -150; next_n.position.x = o.y if not j.arrived else 0.0; next_n.visible = next_n.position.x < 170; works.position.x = 42 + next_n.position.x; works.visible = me.x > -120 and me.x < 125 and next_n.visible; fire_n.visible = me.x > 60 and me.x < 125
	run.visible = here and fall < 40; far.visible = here; run.position.x = -fposmod(g, PER); far.position.x = -fposmod(g * 0.45, PER2)
	if j.down: fall += dt * (6 + fall * 3.5); run.rotation.z = minf(0.12, fall * 0.004)
	else: fall = 0.0; run.rotation.z = 0
	run.position.y = -fall
	for i in cars.size():
		var c: Dictionary = cars[i]; var s = j.cars[i]; if s.on: c.v = 0.0; c.n.position = Vector3(c.x, j.TOP, 0); c.n.rotation = Vector3.ZERO; c.n.visible = me.x > -260 and me.x < 0
		else: c.v += 30 * dt; c.n.position += Vector3(-9 if not j.down else 0, -c.v, 0) * dt; c.n.rotation.z += 0.5 * dt; c.n.visible = c.n.position.y > j.TOP - 40 and me.x < 0
		if s.on and j.riding(): c.n.position.y += 0.03 * sin(time * 23 + i * 1.7) + (0.10 * sin(time * 61) if s.shake > 0 else 0.0); if s.shake > 0: c.n.rotation.z = 0.012 * sin(time * 47)
	for q in posts: var on: bool = lit >= q[0]; q[2].visible = on; q[1].emission_energy_multiplier = 1.5 if on else 0.1
	var A: Array = j.arms(); for a in arms: a[0].visible = false
	for q in A: for a in arms: if a[1] == q[1] and not a[0].visible: a[0].visible = true; a[0].position.x = q[0].get_center().x; break
	for i in presses.size(): var p: Dictionary = j.presses[i]; var v: Dictionary = presses[i]; var tell: bool = p.st == "tell"; v.n.position.y = p.y + (j.PRESS.tall + 0.6) * (1.0 - p.k) + (0.06 * sin(time * 70) if tell else 0.0); v.lamp.emission = Kit.DANGER if p.st in ["tell", "down", "hold"] else Color("E88A42"); v.lamp.emission_energy_multiplier = 2.2 if tell else 0.8; v.g.material_override.set_shader_parameter("power", 0.6 if tell else 0.0)
	for i in cogs.size(): var wh: Dictionary = j.wheels[i]; cogs[i][0].rotation.z = wh.a; for q in wh.plates.size(): var r: Rect2 = wh.plates[q].r; var n: Node3D = cogs[i][1][q]; n.visible = absf(r.position.x - me.x) < 40; n.position = Vector3(r.get_center().x, r.end.y - 0.2, 0)
	fire_n.position.y = j.fire.y; glow_l.light_energy = 2.4 + 0.5 * sin(time * 9) + 0.3 * sin(time * 23)
## the beast as the journey shows it: small and far on another bridge; then on the rails beside the train, always a little behind him, until it falls back and takes the last car. null = it waits in the hall
var deep := 0.0; var bx := 0.0; var out := false
func hunter(dt: float, me: Vector2):
	var h: Array = j.hunter(); beast.on = true; beast.hp = 1000.0; beast.face = 1.0; beast.t += dt
	if h[0]:
		if not out: out = true; bx = minf(h[1], me.x - 34.0); deep = -10.0
		var bite: bool = h[2] > 0.02; var to: float = h[1] - 2.0 if bite else maxf(h[1] - 2.0, me.x - 12.0); var was := bx; bx = move_toward(bx, to, dt * clampf(absf(to - bx) * 3.0, 2.0, 34.0)); deep = lerpf(deep, 0.0 if bite and absf(bx - to) < 7.0 else -10.0, 1 - exp(-7 * dt))
		beast.y = j.TOP - 3.0; beast.x = bx; beast.vx = 9.0 + (bx - was) / maxf(dt, 0.001) * 0.5; var st := "charge" if bite else "chase"; if st != beast.st: beast.st = st; beast.t = 0.0
		return beast
	out = false; if me.x > -288 and me.x < -236: seen_t = maxf(0.0, seen_t) + dt
	elif seen_t >= 0 and me.x < -600: seen_t += dt      # the first look at it: main.gd starts it
	elif me.x < -300: seen_t = -1.0
	if seen_t < 0 or seen_t > 8.0 or me.x > -200: return null
	deep = -45.0; beast.y = place.town.position.y - 10.5; beast.vx = 14.0; beast.x = place.town.position.x - (28.0 - seen_t * 5.0 if w.king else 60.0 - seen_t * 14.0); if beast.st != "chase": beast.st = "chase"; beast.t = 0.0
	return beast
