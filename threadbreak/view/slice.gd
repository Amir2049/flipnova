extends CanvasLayer
# THE FINISHED PICTURE, cut (8.0, shaders/slice.gdshader): under the words and buttons, over the world. The names of great techniques are painted under it, so that a cut goes through them too. Not there when nothing is cut.
const Kit := preload("res://view/kit.gd"); const BIG := preload("res://fonts/londrina-solid-latin-400-normal.woff2")
class Names:
	extends Control
	var t := 9.0; var s := ""; var c := Color.WHITE; var long := 1.2; var at := 0.30; var small := ""
	func _draw() -> void:
		if t > long or s == "": return
		var z := size; var wide := 0.0; var fs := 100; wide = BIG.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x; fs = int(minf(100.0 * z.x * 0.62 / wide, z.y * 0.30)); wide = BIG.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		var inn := clampf(t / 0.16, 0, 1); var out := clampf((t - long + 0.16) / 0.16, 0, 1); var k := lerpf(2.3, 1.0, 1.0 - pow(1.0 - inn, 3.0)) * (1.0 + 0.03 * t); var a := inn * (1.0 - out); var y := z.y * at; draw_set_transform(Vector2(z.x * 0.5, y), -0.045, Vector2(k * (1.0 + 0.5 * out), k * (1.0 - 0.6 * out)))
		var o := Vector2(-wide * 0.5, fs * 0.30); var h := fs * 0.40; var bar := PackedVector2Array([Vector2(-z.x, -h * 0.9), Vector2(z.x, -h * 1.15), Vector2(z.x, h * 1.05), Vector2(-z.x, h * 1.25)]); draw_colored_polygon(bar, Color(0.015, 0.0, 0.03, 0.62 * a))
		draw_string(BIG, o + Vector2(fs, fs) * 0.045, s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(c, a)); draw_string(BIG, o, s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(1.0, 0.98, 0.95, a)); draw_set_transform(Vector2.ZERO)
var names := Names.new(); var rect := ColorRect.new(); var m := ShaderMaterial.new(); var cuts := []; var imp := 0.0; var since := 9.0; var clock := 0.0; var gap := 0.0; var sewn := 0.0; var gap_n := Vector2(1, 0); var gap_o := 0.0; var pull := 0.0; var prefs; var three := [Vector4.ZERO, Vector4.ZERO, Vector4.ZERO]
func setup(p) -> void:
	prefs = p; layer = 0; for n in [names, rect]: n.set_anchors_preset(Control.PRESET_FULL_RECT); n.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(n)
	m.shader = preload("res://shaders/slice.gdshader"); rect.material = m; rect.visible = false
func say(t: String, c: Color, long := 1.25, at := 0.30) -> void: names.s = t; names.c = c; names.t = 0.0; names.long = long; names.at = at
## world -> the measure of the sheet: height 1, the middle 0, y down
func _q(cam: Camera3D, p: Vector2) -> Vector2: var z := names.size; var a := cam.unproject_position(Vector3(p.x, p.y, 0)); return (a - z * 0.5) / z.y
func cut(cam: Camera3D, p: Vector2, d: Vector2, much := 0.03, life := 0.22) -> void:
	var a := _q(cam, p); var b := _q(cam, p + d); var t := b - a; if t.length() < 0.0001: return
	t = t.normalized(); var n := Vector2(-t.y, t.x); cuts.push_front([n, n.dot(a), much * clampf(prefs.shake / 8.0, 0.0, 1.25), 0.0, life]); if cuts.size() > 3: cuts.resize(3)
## one picture in two colours; never twice within half a second, not at all without FLASHES
func impact(long := 0.06, ink := Color(0.03, 0.0, 0.07), paper := Color(1.0, 0.97, 0.95)) -> void:
	if not prefs.flash or since < 0.55: return
	since = 0.0; imp = long; m.set_shader_parameter("ink", Vector3(ink.r, ink.g, ink.b)); m.set_shader_parameter("paper", Vector3(paper.r, paper.g, paper.b))
func clear() -> void: cuts.clear(); imp = 0.0; gap = 0.0; names.t = 9.0; names.queue_redraw()
func tick(real: float) -> void:
	clock += real; since += real; if names.t < names.long + 0.1: names.t += real; names.queue_redraw()
	for i in range(cuts.size() - 1, -1, -1): cuts[i][3] += real; if cuts[i][3] > cuts[i][4]: cuts.remove_at(i)
	for i in 3:
		if i >= cuts.size(): three[i] = Vector4.ZERO; continue
		var q = cuts[i]; var u: float = q[3] / q[4]; var k: float = minf(1.0, u * 9.0) * pow(1.0 - u, 1.4) * (1.0 + 0.25 * sin(u * 22.0)); three[i] = Vector4(q[0].x, q[0].y, q[1], q[2] * k)
	imp = maxf(0.0, imp - real); rect.visible = not cuts.is_empty() or imp > 0.0 or gap > 0.001; if not rect.visible: return
	var z := names.size; m.set_shader_parameter("asp", z.x / maxf(1.0, z.y)); m.set_shader_parameter("cut", three); m.set_shader_parameter("impact", 1.0 if imp > 0.0 else 0.0); m.set_shader_parameter("gap", Vector4(gap_n.x, gap_n.y, gap_o, gap)); m.set_shader_parameter("sewn", sewn); m.set_shader_parameter("pull", pull); m.set_shader_parameter("clock", fmod(clock, 100.0))
