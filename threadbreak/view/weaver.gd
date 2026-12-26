extends Node3D
# He: a small hooded figure, a round pale face with two lit eyes, a long red scarf that shows where he came from. Posed by what the rules say (speed, thread, blow), never the other way round.
const Kit := preload("res://view/kit.gd")
const T := preload("res://sim/tune.gd")
var root := Node3D.new(); var torso := Node3D.new(); var head := Node3D.new(); var legs := []; var arms := []; var eyes := []; var mats := []
var scarf := []; var scarf_v := []; var cloth: MeshInstance3D; var cloth_im := ImmediateMesh.new()
var turn := 0.0; var stride := 0.0; var squash := 0.0; var lean := 0.0; var blink := 2.0; var hurt := 0.0; var spinr := 0.0
var loose := 0.0; var push_x := 0.0; var was_v := Vector2.ZERO; var had := false; var brace := 0.0      # follow-through after letting go, how hard he speeds up or brakes, how deep he lands
var paint := 0      # 0 he: orange scarf, light eyes; 1 the other: pale green scarf, amber eyes and a tall crest, so that they differ in shape as well
var hand := Vector3.ZERO; var spool: MeshInstance3D; var hitk := 0.0; var hitd := Vector2.RIGHT
func _m(mesh: Mesh, mat: Material, at: Vector3, into: Node3D, rot := Vector3.ZERO, sc := Vector3.ONE) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = mat; n.position = at; n.rotation = rot; n.scale = sc; n.layers = 2; into.add_child(n); return n
func _limb(r: float, l: float, mat: Material, tip: Material, at: Vector3, into: Node3D, tr: float) -> Array:      # two pieces and an end: [upper joint, lower joint, tip]
	var a := Node3D.new(); a.position = at; into.add_child(a); var c := CapsuleMesh.new(); c.radius = r; c.height = l + r; c.radial_segments = 10; c.rings = 3; _m(c, mat, Vector3(0, -l / 2, 0), a); var b := Node3D.new(); b.position = Vector3(0, -l, 0); a.add_child(b); _m(c, mat, Vector3(0, -l / 2, 0), b); var s := SphereMesh.new(); s.radius = tr; s.height = tr * 2; s.radial_segments = 12; s.rings = 6; var t := _m(s, tip, Vector3(0, -l, 0), b); return [a, b, t]
func _ready() -> void:
	add_child(root); root.add_child(torso); var cloak := Kit.flat(Color(0.15, 0.25, 0.46), 0.85); var dark := Kit.flat(Color(0.05, 0.06, 0.085), 0.8); var pale := Kit.flat(Kit.CREAM, 0.6); var brass := Kit.flat(Color(0.85, 0.56, 0.22), 0.3, 0.8); var eye := Kit.lamp(Kit.CREAM, 1.5)
	if paint == 1: cloak = Kit.flat(Color(0.30, 0.20, 0.15), 0.85); eye = Kit.lamp(Color(1.0, 0.72, 0.25), 2.6); for i in 3: var fin := BoxMesh.new(); fin.size = Vector3(0.20, 0.26 - i * 0.05, 0.05); _m(fin, Kit.lamp(Color(0.45, 1.0, 0.55), 0.7), Vector3(0.05 - i * 0.17, 0.42 - i * 0.07, 0), head, Vector3(0, 0, 0.35 + i * 0.3))
	for m in [cloak, dark, pale]: m.rim_enabled = true; m.rim = 0.65; m.rim_tint = 0.4
	mats = [cloak, dark, pale]
	var c := CylinderMesh.new(); c.bottom_radius = 0.33; c.top_radius = 0.17; c.height = 0.56; c.radial_segments = 14; _m(c, cloak, Vector3(0, -0.02, 0), torso); var sh := SphereMesh.new(); sh.radius = 0.2; sh.height = 0.36; _m(sh, cloak, Vector3(0, 0.24, 0), torso)
	var belt := TorusMesh.new(); belt.inner_radius = 0.25; belt.outer_radius = 0.33; belt.rings = 16; belt.ring_segments = 6; _m(belt, brass, Vector3(0, -0.12, 0), torso, Vector3.ZERO, Vector3(1, 0.8, 1))
	var sp := CylinderMesh.new(); sp.bottom_radius = 0.17; sp.top_radius = 0.17; sp.height = 0.26; sp.radial_segments = 14; spool = _m(sp, brass, Vector3(-0.27, 0.12, 0), torso, Vector3(PI / 2, 0, 0)); var th := CylinderMesh.new(); th.bottom_radius = 0.19; th.top_radius = 0.19; th.height = 0.15; th.radial_segments = 14; _m(th, Kit.lamp(Color(0.5, 0.9, 1.0), 1.1), Vector3.ZERO, spool)
	torso.add_child(head); head.position = Vector3(0.03, 0.52, 0); var hd := SphereMesh.new(); hd.radius = 0.31; hd.height = 0.58; _m(hd, cloak, Vector3(-0.045, 0.03, 0), head, Vector3.ZERO, Vector3(1.06, 1.06, 1.06)); var tip := CylinderMesh.new(); tip.bottom_radius = 0.2; tip.top_radius = 0.02; tip.height = 0.36; tip.radial_segments = 10; _m(tip, cloak, Vector3(-0.26, 0.22, 0), head, Vector3(0, 0, 1.05))
	var fc := SphereMesh.new(); fc.radius = 0.25; fc.height = 0.46; _m(fc, Kit.flat(Color(0.012, 0.016, 0.03), 1.0), Vector3(0.085, 0.0, 0), head); var hem := TorusMesh.new(); hem.inner_radius = 0.225; hem.outer_radius = 0.30; hem.rings = 22; hem.ring_segments = 8; _m(hem, cloak, Vector3(0.12, 0.01, 0), head, Vector3(0, 0, PI / 2 + 0.12))
	for z in [-0.095, 0.095]: var e := SphereMesh.new(); e.radius = 0.05; e.height = 0.15; eyes.append(_m(e, eye, Vector3(0.30, 0.02, z), head))
	var wrap := TorusMesh.new(); wrap.inner_radius = 0.13; wrap.outer_radius = 0.27; wrap.rings = 16; wrap.ring_segments = 8; _m(wrap, Kit.flat(Color(0.86, 0.16, 0.08) if paint == 0 else Color(0.25, 0.80, 0.35), 0.8), Vector3(0.01, 0.30, 0), torso, Vector3(0, 0, -0.12), Vector3(1, 1.25, 1))      # the scarf goes round his neck before it flies
	for z in [-0.12, 0.12]: legs.append(_limb(0.075, 0.23, dark, dark, Vector3(0, -0.24, z), torso, 0.10))
	for z in [-0.24, 0.24]: arms.append(_limb(0.06, 0.22, cloak, pale, Vector3(0.02, 0.24, z), torso, 0.085))
	for l in legs: var bt := BoxMesh.new(); bt.size = Vector3(0.27, 0.10, 0.17); _m(bt, dark, Vector3(0.055, -0.275, 0), l[1]); var cuff := CylinderMesh.new(); cuff.top_radius = 0.105; cuff.bottom_radius = 0.095; cuff.height = 0.07; cuff.radial_segments = 10; _m(cuff, brass, Vector3(0, -0.14, 0), l[1])      # boots with a sole and a brass cuff
	for i in 2: var cf := CylinderMesh.new(); cf.top_radius = 0.082; cf.bottom_radius = 0.10; cf.height = 0.10; cf.radial_segments = 10; _m(cf, pale, Vector3(0, -0.14, 0), arms[i][1]); var th2 := SphereMesh.new(); th2.radius = 0.042; th2.height = 0.09; th2.radial_segments = 8; th2.rings = 4; _m(th2, pale, Vector3(0.07, -0.20, 0), arms[i][1])      # gloves: a cuff and a thumb
	var gun := BoxMesh.new(); gun.size = Vector3(0.15, 0.20, 0.15); _m(gun, brass, Vector3(-0.055, -0.07, 0), arms[0][1]); var eye2 := CylinderMesh.new(); eye2.top_radius = 0.032; eye2.bottom_radius = 0.032; eye2.height = 0.17; eye2.radial_segments = 8; _m(eye2, Kit.lamp(Kit.CYAN, 1.1), Vector3(-0.055, -0.07, 0), arms[0][1], Vector3(PI / 2, 0, 0))      # what throws the thread, on his forearm
	root.scale = Vector3.ONE * 1.12
	cloth = MeshInstance3D.new(); cloth.layers = 2; cloth.mesh = cloth_im; var sc := Color(0.86, 0.13, 0.08) if paint == 0 else Color(0.25, 0.80, 0.35); var cm := Kit.flat(sc, 0.8); cm.cull_mode = BaseMaterial3D.CULL_DISABLED; cm.emission_enabled = true; cm.emission = sc * 0.8; cm.emission_energy_multiplier = 0.32; cloth.material_override = cm; cloth.custom_aabb = AABB(Vector3(-100, -60, -10), Vector3(900, 260, 20)); cloth.top_level = true; add_child(cloth)
	for i in 12: scarf.append(Vector3.ZERO); scarf_v.append(Vector3.ZERO)
func reset(p: Vector3) -> void: for i in scarf.size(): scarf[i] = p; scarf_v[i] = Vector3.ZERO
func tick(dt: float, time: float, pl, at: Vector2) -> void:
	position = Vector3(at.x, at.y, 0); var v: Vector2 = pl.v; visible = not pl.dead; var face: float = pl.face
	if pl.a: face = signf(v.x) if absf(v.x) > 2.5 else face
	turn = lerpf(turn, 0.0 if face > 0 else PI, 1 - exp(-22 * dt)); root.rotation.y = turn - 0.8 * cos(turn)
	squash = lerpf(squash, 0, 1 - exp(-13 * dt)); hurt = maxf(0, hurt - dt); hitk = maxf(0, hitk - dt * 5.5); blink -= dt; if blink < -0.12: blink = 1.5 + randf() * 3.0
	var ax := clampf((v.x - was_v.x) / maxf(dt, 0.001), -80, 80) if dt > 0.002 else 0.0; was_v = v; push_x = lerpf(push_x, ax * face, 1 - exp(-10 * dt)); loose = maxf(0, loose - dt); brace = maxf(0, brace - dt * 3.2)
	if had and pl.a == null and not pl.ground: loose = 0.32
	had = pl.a != null
	var tilt := 0.0; var L := [[0.0, 0.0], [0.0, 0.0]]; var A := [[0.35, 0.5], [-0.35, 0.6]]; var bob := 0.0; var sp := absf(v.x)      # angles: thigh/upper arm, knee/elbow; + = forward
	if pl.a:
		var d: Vector2 = pl.a.p - at; tilt = -atan2(d.x * face, d.y) * 0.85; var tr := clampf(v.x * face * 0.05, -0.6, 0.9); L = [[0.5 + tr * 0.6, -0.5 - tr * 0.4], [-0.1 - tr * 0.5, -0.9]]; A = [[PI - 0.05, 0.1], [PI + 0.25, 0.35]]
	elif pl.dash_t > 0 or pl.zip_t > 0: var d: Vector2 = pl.dash_v if pl.dash_t > 0 else pl.zip_d; tilt = -PI / 2 * 0.8 + atan2(d.y, absf(d.x) + 0.01) * 0.8; L = [[-0.15, -0.2], [-0.35, -0.5]]; A = [[PI * 0.95, 0.0], [-0.5, 0.2]]
	elif pl.ground and sp > 0.6:
		stride += sp * dt * 1.75; for i in 2: var s := sin(stride + i * PI); var c := cos(stride + i * PI); L[i] = [s * 0.95, -0.35 - maxf(0, c) * 1.25]; A[i] = [-s * 1.0, 1.2]
		tilt = -clampf(sp * 0.026 + push_x * 0.006, -0.45, 0.52); bob = absf(sin(stride)) * 0.05
		if push_x < -28 and sp > 3: L = [[0.75, -0.25], [-0.15, -0.95]]; A = [[-0.5, 0.5], [1.2, 0.5]]; bob = -0.06      # he brakes: one leg out in front, weight back
	elif pl.ground: var b := sin(time * 2.6) * 0.03; A = [[0.25 + b, 0.45], [-0.25 - b, 0.55]]; L = [[0.10, -0.15], [-0.12, -0.1]]; bob = b * 0.4
	elif loose > 0: var u := loose / 0.32; tilt = -clampf(v.x * face * 0.03, -0.3, 0.5) + 0.25 * u; L = [[1.0 - 0.3 * u, -0.5], [0.35 + 0.5 * u, -0.9]]; A = [[2.6 + 0.5 * u, 0.2], [-1.2 - 0.7 * u, 0.3]]      # the arm still shows where the thread was
	elif v.y > 2: tilt = -clampf(v.x * face * 0.025, -0.3, 0.4); L = [[0.9, -1.3], [0.05, -0.7]]; A = [[2.2, 0.4], [-0.7, 0.5]]
	elif v.y > -4: tilt = -clampf(v.x * face * 0.02, -0.3, 0.3); L = [[1.15, -1.7], [0.75, -1.6]]; A = [[1.5, 0.7], [-1.1, 0.7]]      # the top of the jump: knees up
	else: tilt = -clampf(v.x * face * 0.018, -0.3, 0.3); L = [[0.55, -0.8], [-0.35, -0.45]]; A = [[2.4 + sin(time * 14) * 0.15, 0.4], [-2.2 - sin(time * 14) * 0.15, 0.4]]
	if hitk > 0:
		var a := atan2(hitd.y, absf(hitd.x) + 0.001) + PI / 2; var u := 1 - hitk; A[0] = [a + 1.5 - 3.0 * smoothstep(0.0, 0.45, u), 0.15]; A[1] = [a - 2.2 + 1.6 * u, 0.7]; tilt += -0.35 * sin(u * PI)
	if brace > 0 and pl.ground and sp < 9: var q := brace; L = [[0.35 + 1.0 * q, -0.4 - 1.5 * q], [-0.2 + 0.5 * q, -0.3 - 1.6 * q]]; A = [[0.5 + 0.7 * q, 0.2], [-0.6 - 0.9 * q, 0.2]]; tilt -= 0.35 * q; bob -= 0.17 * q
	if pl.stun > 0: tilt = time * 14; L = [[0.7, -0.5], [-0.5, -0.9]]; A = [[2.0, 0.6], [-1.6, 0.4]]
	lean = lerp_angle(lean, tilt, 1 - exp(-(24.0 if pl.stun <= 0 else 60.0) * dt)); torso.rotation.z = lean; var st := clampf(absf(v.y) * 0.007, 0, 0.16) if not pl.ground else 0.0; torso.scale = Vector3(1 + squash * 0.5 - st * 0.5, 1 - squash + st, 1 + squash * 0.5 - st * 0.5); torso.position = Vector3(0, bob - squash * 0.35 - 0.02, 0)
	var kk := 1 - exp(-26 * dt)
	for i in 2: legs[i][0].rotation.z = lerp_angle(legs[i][0].rotation.z, L[i][0], kk); legs[i][1].rotation.z = lerp_angle(legs[i][1].rotation.z, L[i][1], kk); var q: float = kk if hitk <= 0 else 1.0; arms[i][0].rotation.z = lerp_angle(arms[i][0].rotation.z, A[i][0], q); arms[i][1].rotation.z = lerp_angle(arms[i][1].rotation.z, A[i][1], q)
	if pl.a and pl.stun <= 0:      # the arm really points at the ring: the thread starts in his hand
		var to: Vector3 = Vector3(pl.a.p.x, pl.a.p.y, 0) - arms[0][0].global_position; var y := -to.normalized(); var z: Vector3 = root.global_basis.z.normalized(); var x := y.cross(z).normalized(); arms[0][0].global_basis = Basis(x, y, x.cross(y)) * Basis.from_scale(Vector3.ONE * root.scale.x); arms[0][1].rotation.z = 0.05
	head.rotation.z = -lean * 0.45 + clampf(v.y * 0.012, -0.2, 0.25); for e in eyes: e.scale = Vector3(1, 0.12 if blink < 0 else (0.45 if hurt > 0 else 1.0), 1)
	spool.rotation.z += (14.0 if pl.a else 0.0) * dt; hand = arms[0][2].global_position; hand.z = 0
	var fl: bool = pl.safe > 0 and hurt <= 0 and not pl.ground == false or pl.safe > 0 and fmod(time, 0.16) < 0.07; for m in mats: m.emission_enabled = fl and pl.hearts < T.HEARTS; m.emission = Color(0.9, 0.3, 0.2); m.emission_energy_multiplier = 0.6
	_scarf(dt, time, head.global_position + Vector3(-0.16 * face, -0.2, 0.05), v)
func _scarf(dt: float, time: float, at: Vector3, v: Vector2) -> void:
	scarf[0] = at; var seg := 0.17; var n := scarf.size()
	for i in range(1, n):
		var o: Vector3 = scarf[i]; var w := Vector3(sin(time * 7.0 - i * 0.7) * 1.6 - turn_sign() * 2.2, cos(time * 5.3 - i * 0.9) * 1.8 - 4.5, sin(time * 6.1 - i * 0.6) * 1.2); scarf_v[i] = scarf_v[i] * maxf(0, 1 - 9 * dt) + w * dt * 9 * 0.35; scarf[i] = o + scarf_v[i] * dt
		var d: Vector3 = scarf[i] - scarf[i - 1]; var l := d.length(); if l > seg: scarf[i] = scarf[i - 1] + d / l * seg; scarf_v[i] = (scarf[i] - o) / maxf(dt, 0.001) * 0.25 + scarf_v[i] * 0.75
	cloth_im.clear_surfaces(); if not visible: return
	cloth_im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in n: var d: Vector3 = scarf[mini(i + 1, n - 1)] - scarf[maxi(i - 1, 0)]; var s := Vector3(-d.y, d.x, 0.4).normalized() * (0.10 * (1.0 - 0.45 * i / n)); cloth_im.surface_set_normal(Vector3(0, 0.3, 1).normalized()); cloth_im.surface_add_vertex(scarf[i] + s); cloth_im.surface_set_normal(Vector3(0, 0.3, 1).normalized()); cloth_im.surface_add_vertex(scarf[i] - s)
	cloth_im.surface_end()
func turn_sign() -> float: return cos(turn)
