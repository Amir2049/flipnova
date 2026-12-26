extends MeshInstance3D
# The thread itself. Four layers, all measured in points of the picture and not in metres, so that it is the same thread near and far: a dark edge (it can be read in front of a lamp and with the soft light switched off), a halo, a bright core, and pulses that run from the hand to the ring while it pulls.
# It tells him how things stand without a number: a lazy curve when slack, straight and humming when it pulls; cyan, then white, then gold with every blow he lands without touching the floor.
const Kit := preload("res://view/kit.gd")
var im := ArrayMesh.new(); var bag := {}; var light := StandardMaterial3D.new(); var edge := StandardMaterial3D.new()
var shake := 0.0; var burst := []; var born := 0.0; var px := 0.013; var run := 0.0
func _mat(m: StandardMaterial3D, add: bool, order: int) -> void: m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if add else BaseMaterial3D.BLEND_MODE_MIX; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true; m.render_priority = order; m.disable_receive_shadows = true
func _ready() -> void: mesh = im; _mat(edge, false, 3); _mat(light, true, 4); cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; custom_aabb = Kit.EVERYWHERE
static func tone(n: int) -> Color: return Color("64F5FF").lerp(Color("F2EBDD"), clampf(n / 3.0, 0, 1)).lerp(Color("FFD35C"), clampf((n - 2) / 3.0, 0, 1))
func caught() -> void: shake = 1.0; born = 0.0; run = 0.0
func snap(a: Vector2, b: Vector2, c: Color) -> void: if a.distance_to(b) > 0.5: burst.append({"a": a, "b": b, "c": c, "t": 0.0})
## a ribbon: w = half its width, soft = it fades to the sides
func _strip(pts: Array, w: float, c: Color, m: Material, soft := false) -> void:
	var o := c; o.a = 0.0 if soft else c.a; var P := PackedVector3Array(); var N := PackedVector3Array()
	for i in pts.size(): var d: Vector3 = pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)]; P.append(pts[i]); N.append(Vector3(-d.y, d.x, 0).normalized() * w)
	if not bag.has(m): bag[m] = [PackedVector3Array(), PackedColorArray(), PackedInt32Array()]
	var q: Array = bag[m]
	for s in ([1.0, -1.0] if soft else [1.0]):
		var b: int = q[0].size(); for i in P.size(): q[0].append(P[i] + N[i] * s); q[0].append(P[i] if soft else P[i] - N[i]); q[1].append(o); q[1].append(c)
		for i in P.size() - 1: var k := b + i * 2; q[2].append_array([k, k + 1, k + 2, k + 1, k + 3, k + 2])
## all ribbons of one kind are one drawing, however many there are
func _done() -> void:
	for m in [edge, light]:
		if not bag.has(m): continue
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = bag[m][0]; a[Mesh.ARRAY_COLOR] = bag[m][1]; a[Mesh.ARRAY_INDEX] = bag[m][2]; im.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); im.surface_set_material(im.get_surface_count() - 1, m)
	bag.clear()
func _line(a: Vector2, b: Vector2, slack: float, wob: float, time: float, reach: float) -> Array:
	var out := []; var d := b - a; var n := Vector2(-d.y, d.x).normalized(); var k := 22
	for i in k + 1: var u := i / float(k) * reach; var p := a + d * u; p.y -= sin(u * PI) * slack; p += n * sin(u * PI * 3.0) * sin(time * 55) * wob; out.append(Vector3(p.x, p.y, 0.55 * smoothstep(0.0, 0.12, u)))
	return out
func _part(pts: Array, u: float, l: float) -> Array:      # a short piece of the line
	var out := []; for i in 5: var k := clampf(u - l / 2 + l * i / 4.0, 0, 0.9999) * (pts.size() - 1); out.append(pts[int(k)].lerp(pts[int(k) + 1], k - int(k)))
	return out
## ripe: how good it would be to let go now, 0..1. From .62 the thread itself says so: it swells and turns gold
func tick(dt: float, time: float, hand: Vector2, to, slack: float, tension: float, tone_: Color, aim, ripe := 0.0) -> void:
	im.clear_surfaces(); shake = maxf(0, shake - dt * 3.5); born += dt; run += dt * (1.2 + 2.6 * tension)
	if to != null:
		var pts := _line(hand, to, slack, 0.14 * shake + 0.010 * tension, time, clampf(born / 0.05, 0.2, 1)); var good := smoothstep(0.55, 0.85, ripe); var core := (1.6 + 0.4 * tension + 1.1 * good) * px; var c := tone_.lerp(Color("FFD35C"), good * 0.85)
		_strip(pts, core + 5.0 * px, Color(0.01, 0.03, 0.05, 0.42), edge, true); _strip(pts, core + 1.6 * px, Color(0.01, 0.03, 0.05, 0.92), edge)
		c.a = 0.20 + 0.10 * tension; _strip(pts, core + 5.0 * px, c, light, true); c.a = 1.0; _strip(pts, core, c, light); _strip(pts, core * 0.45, Color(0.55, 0.55, 0.55, 1), light)
		if tension > 0.2 and born > 0.08: for i in 2: var u := fmod(run + i * 0.5, 1.0); c.a = 0.55 * tension * sin(u * PI); _strip(_part(pts, u, 0.16), 7.5 * px, c, light, true)
	elif aim != null:      # where it would go: a few faint dashes
		var d: Vector2 = aim - hand; var l := minf(d.length(), 30.0); var u := 0.9 + fmod(time * 1.5, 0.9)
		while u < l - 0.8: var a := hand + d.normalized() * u; var b := hand + d.normalized() * (u + 0.30); var q := [Vector3(a.x, a.y, 0.4), Vector3(b.x, b.y, 0.4)]; _strip(q, 2.2 * px, Color(0.01, 0.03, 0.05, 0.45), edge); _strip(q, 1.1 * px, Color(0.39, 0.96, 1.0, 0.45), light); u += 0.9
	_bursts(dt, time)
	_done()
func _bursts(dt: float, time: float) -> void:
	for i in range(burst.size() - 1, -1, -1):      # let go: it is pulled back to the ring and is gone in a fifth of a second
		var q = burst[i]; q.t += dt; var u: float = q.t / 0.20; if u >= 1: burst.remove_at(i); continue
		var b: Vector2 = q.b; var a: Vector2 = q.a.lerp(b, u * u); var c: Color = q.c; c.a = (1 - u) * 0.8; _strip(_line(a, b, u * 1.4, 0.3 * u, time, 1.0), (2.2 * (1 - u) + 0.6) * px, c, light)
