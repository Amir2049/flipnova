extends Node3D
# THE CLIMB, the picture (sim/climb.gd, sim/journey.gd _heights): pincushions, the pit of pins, padding on the wall he can climb, brass on the two he can only kick off, the king's needles. Pieces: the end of tools/blender/world.py. Reads the rules, changes nothing.
const MODEL := preload("res://models/climb.glb"); const RED := Color(1.0, 0.16, 0.12)
var m; var w; var pads := {}; var spikes := []; var lines: MeshInstance3D; var im := ImmediateMesh.new(); var clock := 0.0
func setup(main, plus) -> void:
	m = main; w = main.w; if w.j.pads.is_empty(): return
	var src := MODEL.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): plus.kit[String(n.name)] = n.mesh
	src.free(); var line = plus._line(2.0); var own: ShaderMaterial = plus._copy(plus.mat); own.next_pass = line
	for s in w.j.pads: var n: MeshInstance3D = plus.one("cushion", Vector3(s.r.get_center().x, s.r.end.y + 0.04, -0.15)); n.material_override = own; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; pads[s] = [n, 9.0]
	for s in w.solids:
		if s.kind == "pins": for i in int(s.r.size.x / 4.0) + 1: for z in [0.2, -3.2]: plus.put("pins", Vector3(s.r.position.x + 1.6 + i * 3.8, s.r.end.y + 0.12, z), 1.0, PI * (i % 2))
		if s.kind == "pins": plus._front(Rect2(s.r.position, s.r.size - Vector2(0, 1.75)), 6)
		if s.slick and s.r.position.x < -650.0:      # brass on the corner he kicks off
			var in_: float = -1.0 if s.r.get_center().x > -686.2 else 1.0; var x: float = s.r.position.x if in_ < 0 else s.r.end.x; var y: float = s.r.end.y - 0.3; while y > maxf(s.r.position.y, -31.0) + 0.1: var h := minf(4.0, y - maxf(s.r.position.y, -31.0)); plus.put("brace", Vector3(x, y, 1.5), Vector3(1.0 if in_ < 0 else -1.0, h / 4.0, 1.0)); y -= 4.0
	for q in [[-741.0, -38.4, -46.0], [-694.0, -31.0, -40.0]]: var y: float = q[1] - 0.25; while y > q[2] + 0.1: var h := minf(4.0, y - q[2]); plus.put("quilt", Vector3(q[0], y, 1.78), Vector3(1.0, h / 4.0, 1.0)); y -= 4.0      # and padding where he climbs
	for q in w.j.needles:
		var n: MeshInstance3D = plus.one("spike", Vector3(q.x0, q.y, 0.15)); n.material_override = own; n.rotation.z = 0.0 if q.d > 0 else PI; spikes.append([q, n, 0.0])
		for x in [q.x0, q.x1]: if (x == q.x0) == (q.d > 0): var e: MeshInstance3D = plus.one("eyelet", Vector3(x - q.d * 0.02, q.y, 0.15), 0.95); e.material_override = own; e.rotation.y = PI / 2 * q.d
	lines = MeshInstance3D.new(); lines.mesh = im; lines.material_override = _ink(); lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; lines.custom_aabb = preload("res://view/kit.gd").EVERYWHERE; add_child(lines)
static func _ink() -> StandardMaterial3D: var q := StandardMaterial3D.new(); q.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; q.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; q.vertex_color_use_as_albedo = true; q.vertex_color_is_srgb = true; q.cull_mode = BaseMaterial3D.CULL_DISABLED; q.render_priority = 5; return q
func bump(s) -> void: if pads.has(s): pads[s][1] = 0.0
func _process(dt: float) -> void:
	if m == null or pads.is_empty() or m.paused: return
	dt *= m.slow if m.stop <= 0 else 0.0; clock += dt; visible = m.pl.p.x < -640.0; if not visible: return
	for s in pads:      # pressed flat, too tall, and it rings out
		var q: Array = pads[s]; q[1] += dt; var t: float = q[1]; var k := 0.0 if t > 0.9 else exp(-6.5 * t) * cos(t * 24.0) * 0.42; q[0].scale = Vector3(1.0 + k * 0.45, 1.0 - k, 1.0 + k * 0.45)
	im.clear_surfaces(); var on := spikes.filter(func(q): return q[0].st == "tell"); if not on.is_empty(): im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for q in spikes:
		var z: Dictionary = q[0]; var l: float = z.x1 - z.x0; var k: float = z.k + (0.012 * sin(clock * 70.0) if z.st == "tell" else 0.0); q[1].position.x = (z.x0 + l * k) if z.d > 0 else (z.x1 - l * k); q[1].scale = Vector3((l * k + 1.3) / 4.9, 1.0, 1.0); q[1].visible = k > 0.001
		if z.st != "tell": continue
		var u: float = 0.5 + 0.5 * sin(clock * 26.0); var n := 9      # where it will be: a row of red wedges across the shaft
		for i in n:
			var x: float = (z.x0 + 0.4 + i * (l - 0.5) / n) if z.d > 0 else (z.x1 - 0.4 - i * (l - 0.5) / n); var c := Color(RED, 0.65 + 0.35 * u)
			for v in [Vector3(0, 0.27, 0.7), Vector3(0, -0.27, 0.7), Vector3(0.42 * z.d, 0, 0.7)]: im.surface_set_color(c); im.surface_add_vertex(Vector3(x, z.y, 0) + v)
	if not on.is_empty(): im.surface_end()
