extends MeshInstance3D
# The thread itself: a bright core and a soft glow. It tells him how things stand without a number: thin and still when slack, thick and humming when it pulls; white, then blue, then gold with every blow he lands without touching the floor.
var im := ImmediateMesh.new(); var mat := StandardMaterial3D.new()
var shake := 0.0; var burst := []; var born := 0.0
func _ready() -> void:
	mesh = im; mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mat.cull_mode = BaseMaterial3D.CULL_DISABLED; mat.vertex_color_use_as_albedo = true; mat.disable_fog = true; material_override = mat; cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; custom_aabb = AABB(Vector3(-100, -60, -10), Vector3(500, 160, 20))
static func tone(n: int) -> Color: return Color(0.85, 0.95, 1.0).lerp(Color(0.25, 0.85, 1.0), clampf(n / 2.0, 0, 1)).lerp(Color(1.0, 0.72, 0.18), clampf((n - 2) / 3.0, 0, 1))
func caught() -> void: shake = 1.0; born = 0.0
func snap(a: Vector2, b: Vector2, c: Color) -> void: burst.append({"a": a, "b": b, "c": c, "t": 0.0})
func _strip(pts: Array, w: float, c: Color) -> void:
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in pts.size():
		var d: Vector3 = (pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)]); var n := Vector3(-d.y, d.x, 0).normalized() * w; im.surface_set_color(c); im.surface_add_vertex(pts[i] + n); im.surface_set_color(c); im.surface_add_vertex(pts[i] - n)
	im.surface_end()
func _line(a: Vector2, b: Vector2, slack: float, wob: float, time: float, reach: float) -> Array:
	var out := []; var d := b - a; var n := Vector2(-d.y, d.x).normalized(); var k := 18
	for i in k + 1: var u := i / float(k) * reach; var p := a + d * u; p.y -= sin(u * PI) * slack; p += n * sin(u * PI * 3.0) * sin(time * 55) * wob; out.append(Vector3(p.x, p.y, 0.15))
	return out
func tick(dt: float, time: float, hand: Vector2, to, slack: float, tension: float, tone_: Color, aim) -> void:
	im.clear_surfaces(); shake = maxf(0, shake - dt * 3.5); born += dt
	if to != null:
		var pts := _line(hand, to, slack, 0.16 * shake + 0.012 * tension, time, clampf(born / 0.05, 0.2, 1)); _strip(pts, 0.20 + 0.10 * tension, tone_ * Color(1, 1, 1, 0.16)); _strip(pts, 0.075, tone_ * Color(1, 1, 1, 0.5)); _strip(pts, 0.032 + 0.02 * tension, Color(1, 1, 1, 0.95))
	elif aim != null:      # where it would go: a few faint dashes
		var d: Vector2 = aim - hand; var l := d.length(); var u := 0.9 + fmod(time * 1.5, 0.9)
		while u < l - 0.8: var a := hand + d / l * u; var b := hand + d / l * (u + 0.28); _strip([Vector3(a.x, a.y, 0.1), Vector3(b.x, b.y, 0.1)], 0.022, Color(0.5, 0.9, 1.0, 0.34)); u += 0.9
	for i in range(burst.size() - 1, -1, -1):
		var q = burst[i]; q.t += dt; var u: float = q.t / 0.22; if u >= 1: burst.remove_at(i); continue
		var b: Vector2 = q.b; var a: Vector2 = q.a.lerp(b, u * u); var c: Color = q.c; c.a = (1 - u) * 0.7; _strip(_line(a, b, u * 1.4, 0.3 * u, time, 1.0), 0.05 * (1 - u) + 0.01, c)
