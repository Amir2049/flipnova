extends Node3D
# Everything that bursts in BURN HIS FLEET, two calls for all of it: smoke behind, fire before it (shaders/blast.gdshader). One blast = a dark moment and a white one, bubbles of fire, a torn ring, smoke that stays, sparks, pieces, light.
# Behind him, never on him: his plane is z 0, a blast stands at -0.7 and deeper. FLASHES OFF: no white. Only looks.
const FIRE := 150; const SMOKE := 110; const Kit := preload("res://view/kit.gd"); const SHADER := preload("res://shaders/blast.gdshader")
var fire := MultiMesh.new(); var smoke := MultiMesh.new(); var F := []; var S := []; var mat_ := []; var bits; var marks; var prefs; var n := 0.0; var last_flash := 9.0; var thin := 1.0; var much := 1.0      # much: how big a star may be, less where the eye is near
func _mm(mm: MultiMesh, count: int, pr: int) -> void:
	var q := QuadMesh.new(); q.size = Vector2(2, 2); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = q; mm.instance_count = count; mm.visible_instance_count = 0; var m := ShaderMaterial.new(); m.shader = SHADER; m.set_shader_parameter("strokes", preload("res://models/strokes.webp")); m.render_priority = pr; mat_.append(m)
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = Kit.EVERYWHERE.grow(120.0); add_child(o)
func setup(b, m, p) -> void: bits = b; marks = m; prefs = p; _mm(smoke, SMOKE, 1); _mm(fire, FIRE, 2)
func clear() -> void: F.clear(); S.clear()
## k: 0 fire, 1 smoke, 2 flash, 3 ring, 4 glint
func put(k: int, p: Vector3, r: float, life: float, wait := 0.0, heat := 0.0, v := Vector3.ZERO) -> void:
	var L := S if k == 1 else F; if L.size() >= (SMOKE if k == 1 else FIRE): return
	n += 1.0; L.append([p, r, life, -wait, fmod(n * 0.618, 1.0) * 40.0, k, heat, v])
func glint(p: Vector2, r := 1.3, c := 0, life := 0.28, z := 1.0) -> void: put(4, Vector3(p.x, p.y, z), r * much, life, 0.0, c)
## r = how far it reaches (the same number the rules use). power 0..1: how much stands round it
func boom(p: Vector2, r: float, power := 0.6, z := -0.9) -> void:
	var at := Vector3(p.x, p.y, z); var white: bool = prefs.flash and last_flash > 0.34; if white and power > 0.3: put(2, at + Vector3(0, 0, 0.3), r * 1.25, 0.11); last_flash = 0.0
	put(0, at, r * 1.20, 0.46 + 0.04 * r); if power > 0.3 and r < 5.5: put(3, at + Vector3(0, 0, 0.1), r * 1.5, 0.26, 0.03)
	for i in 1 + int(power * 2.4): var a := randf() * TAU; put(0, at + Vector3(cos(a) * r * 0.55, sin(a) * r * 0.45 + 0.3, -0.3 * i), r * (0.45 + randf() * 0.35), 0.40 + randf() * 0.25, 0.04 + randf() * 0.12, -0.2, Vector3(cos(a), sin(a) + 0.6, 0) * 2.2)
	for i in int((1.0 + power * 2.0) * thin): var a := randf() * TAU; put(1, at + Vector3(cos(a) * r * 0.4, sin(a) * r * 0.3 + 0.2, -0.8 - 0.4 * i), r * (0.8 + randf() * 0.5), 1.0 + randf() * 0.7, 0.08 + randf() * 0.10, 0.0, Vector3(cos(a) * 0.9, 1.5 + randf() * 1.4, 0))
	if absf(z) > 14.0: return
	bits.sparks(p, Vector2.ZERO, 5 + int(power * 11), 9 + r * 2.6, Color(1.0, 0.62, 0.22)); marks.light(p, Color(1.0, 0.55, 0.25), 3.0 + power * 6.0, 0.16 + 0.05 * r)
	marks.debris(p, 2 + int(power * 5), 7 + r * 1.6, [Color("3A2A8C"), Color("C41F4E"), Color("E8A83C")][randi() % 3], 0.8, Vector2(0, 0.6), 0.22 + 0.10 * r * power)
func far_boom(p: Vector3, r: float) -> void: put(2, p, r * 1.2, 0.12); put(0, p, r, 0.7); put(1, p + Vector3(0, 0.3 * r, -1), r * 1.1, 2.4, 0.2, 0.0, Vector3(0, 0.8, 0))
func tick(dt: float) -> void:
	last_flash += dt; for m in mat_: m.set_shader_parameter("calm", 0.0 if prefs.flash else 1.0)
	_draw_(F, fire, dt); _draw_(S, smoke, dt)
func _draw_(L: Array, mm: MultiMesh, dt: float) -> void:
	var k := 0
	for i in range(L.size() - 1, -1, -1):
		var q = L[i]; q[3] += dt; if q[3] >= q[2]: L.remove_at(i); continue
	for q in L:
		if q[3] < 0.0: continue
		q[0] += q[7] * dt; q[7] *= maxf(0.0, 1.0 - 1.6 * dt); mm.set_instance_transform(k, Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * q[1]), q[0])); mm.set_instance_custom_data(k, Color(q[3] / q[2], q[4], q[5], q[6])); k += 1
	mm.visible_instance_count = k
