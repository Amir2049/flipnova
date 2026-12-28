extends Node3D
# HIS ROPES ON THE WAY, the picture: thick hemp in gold, twisted out of three strands, tied to a cleat of brass, a seal with his crown at the height of a man. Nothing else in the game is a golden line from the floor into the sky.
# Cut: the upper part whips up and away, the lower one falls over, the marionette that hung on it comes down. Reads sim/stays.gd.
const H := 5.2; const R := 0.17; const PITCH := 1.3; const DOLLS := ["doll0", "doll1", "doll2"]
const GLOW := preload("res://shaders/stay.gdshader")
var w; var m; var rows := []; var mat: ShaderMaterial; var clock := 0.0
static func rope(l: float, r: float) -> ArrayMesh:      # three strands round each other
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var n := int(l / PITCH * 10.0); var base := 0
	for s in 3:
		for i in n + 1:
			var y := l * i / n; var a := s * TAU / 3.0 + y / PITCH * TAU / 3.0; var c := Vector3(cos(a) * r * 0.62, y, sin(a) * r * 0.62)
			for j in 7: var b := j / 6.0 * TAU; var d := Vector3(cos(b), 0, sin(b)); st.set_normal(d); st.set_uv(Vector2(j / 6.0, y / l)); st.add_vertex(c + d * r * 0.62)
		for i in n: for j in 6: var a := base + i * 7 + j; for q in [a, a + 7, a + 1, a + 1, a + 7, a + 8]: st.add_index(q)
		base += (n + 1) * 7
	return st.commit()
func setup(main, plus) -> void:
	m = main; w = main.w; mat = ShaderMaterial.new(); mat.shader = GLOW; mat.set_shader_parameter("strokes", plus.STROKES); mat.set_shader_parameter("grain", main.place.grain); var line = plus._line(2.2); mat.next_pass = line
	var one_ := rope(H, R); var i := 0
	for s in w.stays.list:
		var n := Node3D.new(); add_child(n); n.position = Vector3(s.x, s.y0, 0.0); var up := Node3D.new(); n.add_child(up); var low := Node3D.new(); n.add_child(low); var parts := []
		for k in 6: var q := MeshInstance3D.new(); q.mesh = one_; q.material_override = mat; q.position.y = 0.35 + k * H; q.custom_aabb = AABB(Vector3(-1, -1, -1), Vector3(2, H + 2, 2)); up.add_child(q); parts.append(q)
		var stump := MeshInstance3D.new(); stump.mesh = one_; stump.material_override = mat; stump.position.y = 0.35; stump.visible = false; low.add_child(stump)
		var cleat: MeshInstance3D = plus.one("reel", Vector3.ZERO, 0.62); cleat.get_parent().remove_child(cleat); n.add_child(cleat); cleat.position = Vector3(0, 0, 0)
		var seal := Node3D.new(); up.add_child(seal); seal.position = Vector3(0, 2.7, 0.30); var gold := StandardMaterial3D.new()
		for z in [[0.62, 0.10, Color("7A1420")], [0.52, 0.16, Color("FFCB55")]]: var d := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = z[0]; c.bottom_radius = z[0]; c.height = z[1]; c.radial_segments = 20; c.rings = 1; d.mesh = c; var g := ShaderMaterial.new(); g.shader = GLOW; g.set_shader_parameter("flat_", 1.0); g.set_shader_parameter("tint", z[2]); g.set_shader_parameter("strokes", plus.STROKES); g.set_shader_parameter("grain", main.place.grain); d.material_override = g; d.rotation.x = PI / 2; seal.add_child(d)
		var cr := MeshInstance3D.new(); cr.mesh = _crown(); var cg := ShaderMaterial.new(); cg.shader = GLOW; cg.set_shader_parameter("flat_", 1.0); cg.set_shader_parameter("tint", Color("7A1420")); cg.set_shader_parameter("strokes", plus.STROKES); cg.set_shader_parameter("grain", main.place.grain); cr.material_override = cg; cr.position.z = 0.10; seal.add_child(cr)
		var doll: MeshInstance3D = plus.one(DOLLS[i % 3], Vector3(s.x + 4.4, s.y0 + 12.5, -5.6), 1.25); i += 1
		rows.append({"s": s, "n": n, "up": up, "low": low, "stump": stump, "parts": parts, "seal": seal, "doll": doll, "home": doll.position, "v": 0.0, "t": 9.0 if s.cut else -1.0}); _rest(rows[-1])
static func _crown() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_normal(Vector3(0, 0, 1)); var P := [[-0.30, -0.20], [0.30, -0.20], [0.30, 0.0], [-0.30, 0.0]]; for q in [0, 1, 2, 0, 2, 3]: st.add_vertex(Vector3(P[q][0], P[q][1], 0))
	for x in [-0.20, 0.0, 0.20]: for q in [[-0.11, 0.0], [0.11, 0.0], [x * 0.35, 0.26 if x == 0.0 else 0.20]]: st.add_vertex(Vector3(x + q[0], q[1] - 0.01, 0))
	return st.commit()
func _rest(q: Dictionary) -> void:
	var cut: bool = q.s.cut; q.up.visible = not cut; q.up.position = Vector3.ZERO; q.up.rotation = Vector3.ZERO; q.low.rotation = Vector3.ZERO; q.stump.visible = cut; q.stump.scale = Vector3(1, 0.16, 1); q.doll.visible = not cut; q.doll.position = q.home; q.doll.rotation = Vector3.ZERO; q.v = 0.0; q.t = 9.0 if cut else -1.0
func _process(dt: float) -> void:
	if m.paused: return
	dt *= m.slow if m.stop <= 0 else 0.0; clock += dt; var x: float = m.pl.p.x; mat.set_shader_parameter("at", clock)
	for q in rows:
		if absf(q.s.x - x) > 70.0: if q.s.cut != (q.t > 0.0): _rest(q)
		if absf(q.s.x - x) > 70.0: q.n.visible = false; q.doll.visible = false; continue
		q.n.visible = true; if not q.s.cut:
			if q.t > 0.0: _rest(q)
			q.doll.visible = true; q.up.rotation.z = 0.012 * sin(clock * 1.1 + q.s.i); q.seal.rotation.y = 0.35 * sin(clock * 0.9 + q.s.i); q.doll.rotation.z = 0.07 * sin(clock * 0.8 + q.s.i * 2.0); q.doll.rotation.y = 0.4 * sin(clock * 0.37 + q.s.i); continue
		if q.t < 0.0: q.t = 0.0; q.v = 6.0; q.stump.visible = true
		if q.t > 3.0: q.up.visible = false; q.doll.visible = false; continue
		q.t += dt; var h: float = clampf(q.s.at - q.s.y0, 0.8, 4.4); q.v += 130.0 * dt; q.up.position.y += q.v * dt; q.up.rotation.z = 0.35 * sin(q.t * 26.0) * exp(-q.t * 3.0); q.up.visible = q.t < 0.9      # up it goes
		q.stump.scale.y = lerpf(h / H, 0.16, smoothstep(0.1, 0.7, q.t)); q.low.rotation.z = -1.3 * sin(minf(1.0, q.t * 1.6) * PI) * exp(-q.t * 1.2)
		q.doll.position.y = maxf(q.home.y - 24.0 * q.t * q.t, q.home.y - 30.0); q.doll.rotation.z = -1.9 * q.t; q.doll.rotation.x = 1.2 * q.t; q.doll.visible = q.t < 1.4
