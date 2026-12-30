extends Node3D
# HE (4.0): one skinned body with a real skeleton, moved by the poses of view/moves.gd. Same outside as view/weaver.gd (the old one, still used by the rival and with --body=old), so everything else reads him as before.
# (made by hand since 4.0.) Who moves what: moves.gd says the pose, `off` carries what was left of the last one until it is gone (no pop, no late blow), then hands that hold a thread point along it, feet that stand stand flat, cloth follows by itself.
const Kit := preload("res://view/kit.gd"); const T := preload("res://sim/tune.gd"); const Kx := preload("res://sim/attacks.gd"); const M := preload("res://view/moves.gd"); const MODEL := preload("res://models/hero.glb")
var root := Node3D.new(); var torso := Node3D.new(); var head := Node3D.new(); var eyes := []; var mats := []; var skin := {}; var paint := 0
var scarf := []; var scarf_v := []; var cloth: MeshInstance3D; var cloth_im := ImmediateMesh.new()
var squash := 0.0; var blink := 2.0; var hurt := 0.0; var near := 0.0; var front := 0.0; var base_z := 0.0; var deep := 0.0; var size_ := 1.0; var brace := 0.0; var low := -999.0; var tone := Color("64F5FF"); var hand := Vector3.ZERO; var spool: Node3D
var skel: Skeleton3D; var body: MeshInstance3D; var b := {}; var side := 1.0; var yaw := -40.0; var turn := 0.0
var cur := M.state("idle").duplicate(); var off := PackedFloat32Array(); var off_t := 9.0; var off_l := 0.1; var key := "idle"; var first := M.state("idle"); var serial := -1
var phase := 0.0; var foot_y := 0.0; var grip := 0.0; var stretch_a := 1.0; var stretch_l := 1.0; var was_v := Vector2.ZERO; var push_x := 0.0; var had := false; var loose := 0.0; var flip := 0.0; var flip_l := 0.5; var land := 9.0; var cloth_d := []; var still := 0.0; var cheer := false; var perch := false
var needle: MeshInstance3D; var wheel: MeshInstance3D; var hand_n := Vector3.ZERO; var foot_n := Vector3.ZERO; var trail := []; var turn_w := 0.0; var fly_n := 0.0
func _cloth(c: Color, deep: Color, rim := 0.5, rough := 0.85, metal := 0.0) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = preload("res://shaders/cloth.gdshader"); m.set_shader_parameter("tint", c); m.set_shader_parameter("deep", deep); m.set_shader_parameter("rim", rim); m.set_shader_parameter("rough", rough); m.set_shader_parameter("metal", metal); m.set_shader_parameter("edge", c.lerp(Color(0.62, 0.84, 1.0), 0.5)); return m
func _m(mesh: Mesh, mat: Material, at: Vector3, into: Node3D, rot := Vector3.ZERO, sc := Vector3.ONE) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = mat; n.position = at; n.rotation = rot; n.scale = sc; n.layers = 2; into.add_child(n); return n
func _ready() -> void:
	add_child(root); root.add_child(torso); var src: Node3D = _model().instantiate(); skel = src.find_children("*", "Skeleton3D", true, false)[0]; body = src.find_child("hero", true, false); if not body is MeshInstance3D: body = skel.find_children("*", "MeshInstance3D", true, false)[0]
	var leather := _cloth(Color("3A2E34"), Color("0B0A10"), 0.3, 0.55); var cloak := _cloth(Color("16337A"), Color("050A20")); var pale := _cloth(Color("D6C8B2"), Color("5A4E48"), 0.25); var brass := _cloth(Color("D08A34"), Color("4A2A10"), 0.15, 0.32, 0.7)
	skin = {"cloth": cloak, "cloth2": _cloth(Color("1F4596"), Color("081230"), 0.65), "trim": _cloth(Color("C08A44"), Color("4A2A12"), 0.15, 0.45, 0.45), "leather": leather, "brass": brass, "glow": Kit.lamp(Color(0.40, 0.92, 1.0), 1.25), "pale": pale, "linen": _cloth(Color("7A8299"), Color("1E2230"), 0.35), "steel": _cloth(Color("DCE6EE"), Color("5C6C7C"), 0.5, 0.22, 0.6), "void": Kit.flat(Color(0.006, 0.009, 0.02), 1.0)}
	_skin(); mats = [cloak, leather, pale, skin.linen, skin.cloth2]; _dress(body); var rig := skel.get_parent(); src.remove_child(rig); rig.owner = null; torso.add_child(rig); body.extra_cull_margin = 3.0
	needle = _loose(src.find_child("needle", true, false)); wheel = _loose(src.find_child(_wheel(), true, false)); wheel.visible = false; src.free()
	for i in skel.get_bone_count(): b[skel.get_bone_name(i)] = i
	if not b.has("reel"): for k in b.keys(): if k.begins_with("reel"): b["reel"] = b[k]
	var at := BoneAttachment3D.new(); at.bone_name = "head"; skel.add_child(at); at.add_child(head); head.position = Vector3(0.022, 0.12, 0); head.scale = Vector3.ONE * 0.64; spool = Node3D.new(); add_child(spool)
	var eye := Kit.lamp(Kit.CREAM, 1.9); for z in [-0.088, 0.088]: var e := SphereMesh.new(); e.radius = 0.052; e.height = 0.165; e.radial_segments = 12; e.rings = 6; eyes.append(_m(e, eye, Vector3(0.150, 0.02, z), head))
	var wrap := TorusMesh.new(); wrap.inner_radius = 0.085; wrap.outer_radius = 0.185; wrap.rings = 18; wrap.ring_segments = 8; var c2 := BoneAttachment3D.new(); c2.bone_name = "chest"; skel.add_child(c2); _m(wrap, _cloth(Color(0.86, 0.14, 0.08), Color(0.30, 0.02, 0.03), 0.3), Vector3(-0.012, 0.262, 0), c2, Vector3(0, 0, -0.06), Vector3(1, 0.9, 1))
	root.scale = Vector3.ONE * 1.30; off.resize(M.SIZE); off.fill(0.0)
	cloth = MeshInstance3D.new(); cloth.layers = 2; cloth.mesh = cloth_im; var sc := Color(0.86, 0.13, 0.08); var cm := _cloth(sc, sc * Color(0.30, 0.18, 0.25), 0.2); cm.set_shader_parameter("ribbon", 1.0); cloth.material_override = cm; cloth.custom_aabb = Kit.EVERYWHERE; cloth.top_level = true; add_child(cloth)
	var bm := StandardMaterial3D.new(); bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bm.cull_mode = BaseMaterial3D.CULL_DISABLED; bm.vertex_color_use_as_albedo = true; bm.disable_fog = true; blade.mesh = blade_im; blade.material_override = bm; blade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; blade.top_level = true; blade.custom_aabb = Kit.EVERYWHERE; add_child(blade)
	for i in 12: scarf.append(Vector3.ZERO); scarf_v.append(Vector3.ZERO)
	for i in 8: cloth_d.append(Vector3.DOWN)
## what another man with the same bones brings with him (view/sever.gd)
func _model() -> PackedScene: return MODEL
func _skin() -> void: pass
func _wheel() -> String: return "spool"
func _dress(n: MeshInstance3D) -> void: n.layers = 2; for i in n.mesh.get_surface_count(): n.set_surface_override_material(i, skin[n.mesh.surface_get_material(i).resource_name.get_slice(".", 0)])
func _loose(o: MeshInstance3D) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = o.mesh; n.top_level = true; add_child(n); _dress(n); return n
## the king's crown in his size: a prize that stays on his head. One stone more for every king
var crown_n: Node3D; var crown_t := 9.0
func crown(n: int, new_ := false) -> void:
	if crown_n: crown_n.queue_free(); crown_n = null
	if n <= 0: return
	crown_n = Node3D.new(); head.add_child(crown_n); crown_n.position = Vector3(-0.05, 0.27, 0); crown_n.rotation.z = 0.16; var gold: Material = skin.brass; var band := CylinderMesh.new(); band.top_radius = 0.165; band.bottom_radius = 0.145; band.height = 0.09; band.radial_segments = 16; _m(band, gold, Vector3.ZERO, crown_n)
	for i in 6: var a := i * TAU / 6 + 0.26; var sp := CylinderMesh.new(); sp.top_radius = 0.004; sp.bottom_radius = 0.042; sp.height = 0.13; sp.radial_segments = 6; _m(sp, gold, Vector3(cos(a) * 0.155, 0.10, sin(a) * 0.155), crown_n, Vector3(-sin(a) * 0.12, 0, -cos(a) * 0.12)); var b := SphereMesh.new(); b.radius = 0.022; b.height = 0.044; b.radial_segments = 8; b.rings = 4; _m(b, gold, Vector3(cos(a) * 0.17, 0.175, sin(a) * 0.17), crown_n)
	for i in n: var st := SphereMesh.new(); st.radius = 0.028; st.height = 0.056; st.radial_segments = 8; st.rings = 4; var a := (i - (n - 1) / 2.0) * 0.55; _m(st, Kit.lamp([Color(1.0, 0.25, 0.2), Color(0.4, 0.95, 1.0), Color(1.0, 0.83, 0.36)][i], 1.6), Vector3(cos(a) * 0.162, 0.005, sin(a) * 0.162), crown_n)
	crown_t = 0.0 if new_ else 9.0
func reset(p: Vector3) -> void:
	for i in scarf.size(): scarf[i] = p; scarf_v[i] = Vector3.ZERO
	trail.clear(); off.fill(0.0); key = ""; flip = 0.0; land = 9.0

# ------------------------------------------------------------------ which pose
## [name, pose, how long the change takes]. The first that is true wins, like the rules decide it
## what his rope does (14.0); in the film scenes of the sky a dummy stands in for him, that one has no rope
func _rope(pl, k: String): var ro = pl.wv.get("rope"); return ro.get(k) if ro else null
func _choose(pl, dt: float, time: float, v: Vector2) -> Array:
	var sp := absf(v.x); var fv: float = v.x * pl.face; var g: bool = pl.ground
	if cheer and g: return ["cheer", M.mix(M.state("cheer"), M.state("idle"), 0.10 + 0.10 * sin(time * 5.0)), 0.2]
	if pl.get("w") and pl.w.get("props") and pl.w.props:      # in the mouth of a cannon he sits with his arms on the edge, out of it he is the ball himself
		var gun = pl.w.props.inside; if gun: var h := M.state("lifted").duplicate(); h[M.AT.r + 2] = 90.0 - rad_to_deg(gun.aim().angle()); return ["loaded", h, 0.06]
		if pl.w.props.shot and not g: var o := M.state("zip").duplicate(); o[M.AT.r + 2] = 78.0 - rad_to_deg(atan2(v.y, absf(v.x) + 0.01)) * 0.95; o[M.AT.r + 1] += time * 540.0; return ["shot", o, 0.08]
	if pl.lift_t > 0: return ["lifted", M.state("lifted"), 0.12]
	if pl.stun > 0: var o := M.state("stun").duplicate(); o[M.AT.r + 2] += time * 700.0; return ["stun", o, 0.05]
	if pl.hit_t >= 0 and M.BLOWS.has(pl.id):
		if serial != pl.serial or key != "!" + pl.id: serial = pl.serial; first = _settled(); key = ""      # the same blow again starts from where he is
		var up: float = pl._up(); var o: Dictionary = Kx.A[pl.id]; var live: float = o.f[1] * Kx.F; var back: float = o.f[2] * Kx.F; var t: float = pl.hit_t / maxf(0.001, up) if pl.hit_t < up else 1.0 + (pl.hit_t - up) / live if pl.hit_t < up + live else 2.0 + (pl.hit_t - up - live) / back
		if pl.id == "snip" and t > 1.0: t = minf(t, 1.88) if snap_t < 0.0 else 1.88 + snap_t * 2.3
		return ["!" + pl.id, M.at(pl.id, minf(t, 3.0), first), 0.0]
	if snap_t >= 0.0: return ["!snip", M.at("snip", 1.88 + snap_t * 2.3, first), 0.0]      # the rope is through, the arm is not yet
	if pl.wv.q: var h := M.state("hold" if g else "hold_air").duplicate(); var an: float = pl.wv.ang; h[M.AT.r + 2] -= 9.0 * pl.wv.power(); h[M.AT.r] += 5.0 * sin(an * 2.0); return ["haul", M.state("haul"), 0.06] if pl.wv.reeling else ["hold", h, 0.05]
	if _rope(pl, "ball") and pl.a: var h := M.state("ball").duplicate(); var way: Vector2 = pl.a.p - pl.p; h[M.AT.r + 2] += rad_to_deg(atan2(way.x * pl.face, maxf(0.3, way.y))) * 0.45; h[M.AT.r] += 6.0 * sin(time * 9.0); return ["ball", h, 0.08]
	if pl.wind >= 0:
		var k := clampf(pl.wind / 0.42, 0, 1); var h := M.mix(M.state("wind"), M.state("wind_full"), k); h[M.AT.A + 1] += (14.0 + 22.0 * k) * sin(time * (22.0 + 16.0 * k)); h[M.AT.A] += (14.0 + 22.0 * k) * cos(time * (22.0 + 16.0 * k)); if not g: for i in 10: h[M.AT.L + i] = M.state("top")[M.AT.L + i]
		return ["wind", h, 0.07]
	if pl.parry_t > 0 and g: return ["parry", M.state("parry"), 0.03]
	if pl.a and pl.zip_t <= 0:
		var d: Vector2 = pl.a.p - pl.p; var an := atan2(-d.x * pl.face, maxf(0.3, d.y)); var fast := clampf(v.length() / 16.0, 0, 1); var o := M.mix(M.state("hang"), M.state("hang_low"), fast); var out := smoothstep(0.25, 1.0, an) * (0.35 + 0.65 * smoothstep(-3.0, 8.0, fv)); var bk := smoothstep(-0.25, -1.0, an) * smoothstep(8.0, -3.0, fv) + smoothstep(-0.25, -1.0, an) * 0.5
		o = M.mix(o, M.state("hang_fore"), clampf(out, 0, 1)); o = M.mix(o, M.state("hang_back"), clampf(bk, 0, 1)); o[M.AT.r + 2] += rad_to_deg(-an) * 0.45; return ["hang", o, 0.14]
	if pl.zip_t > 0 or pl.dash_t > 0:
		var d: Vector2 = pl.zip_d if pl.zip_t > 0 else pl.dash_v; var o := M.state("zip" if pl.zip_t > 0 else "dash").duplicate(); o[M.AT.r + 2] = 78.0 - rad_to_deg(atan2(d.y, absf(d.x) + 0.01)) * 0.95; if pl.dash_t > 0: turn_w += dt * 1500.0; o[M.AT.r + 1] -= turn_w
		return ["dash", o, 0.05]
	turn_w = 0.0
	if hurt > 0.12: return ["hurt", M.state("hurt"), 0.04]
	if pl.line: var dr: float = pl.line.draw; var o := M.mix(M.state("line"), M.state("line_low"), clampf(dr * 1.4, 0, 1)); o[M.AT.r] += 6.0 * sin(time * 5.0); o[M.AT.A + 1] += 14.0 * sin(time * 6.0); o[M.AT.B + 1] -= 14.0 * sin(time * 6.0); return ["line", o, 0.12]
	var cl = pl.cl if "cl" in pl else null      # his rival and the puppets stand in this body too, and they do not climb
	if cl and cl.holds():
		if pl.v.y > 0.5: phase += pl.v.y * dt / 1.7; var u := 0.5 + 0.5 * sin(phase * TAU); return ["wall", M.mix(M.state("wall_a"), M.state("wall_b"), smoothstep(0.15, 0.85, u)), 0.07]
		return ["slide", M.state("wall_slide"), 0.09]
	if cl and cl.kick_t > 0: return ["kickoff", M.state("kickoff"), 0.04]
	if cl and cl.open(): var o := M.state("sail").duplicate(); o[M.AT.r] += 5.0 * sin(time * 2.6); o[M.AT.L] += 9.0 * sin(time * 3.4); o[M.AT.M] += 9.0 * sin(time * 3.4 + 1.2); return ["sail", o, 0.13]
	if g:
		if sp > 0.6:
			if push_x < -28 and sp > 3: return ["brake", M.state("brake"), 0.09]
			var k := smoothstep(7.0, 12.5, sp); phase += sp * dt / lerpf(2.5, 4.3, k); var o := M.run(phase, k); o[M.AT.r + 2] += clampf(push_x * 0.25, -8, 14); var u := brace * smoothstep(0.0, 0.5, brace); if u > 0: o = M.mix(o, M.state("crouch"), 0.5 * u)
			return ["run", o, 0.11]
		if brace > 0.03: return ["crouch", M.mix(M.state("idle"), M.state("crouch"), clampf(brace * 1.3, 0, 1)), 0.05]
		still += dt; if perch: return ["perch", M.mix(M.state("perch"), M.state("crouch"), 0.12 + 0.08 * sin(time * 1.7)), 0.3]
		return ["idle", M.mix(M.state("idle"), M.state("idle_b"), 0.5 + 0.5 * sin(time * 2.3)), 0.16]
	if loose > 0 and v.y > -6: return ["free", M.state("free"), 0.10]
	if v.y > 3: return ["up", M.state("up"), 0.08]
	var o2 := M.mix(M.state("top"), M.state("up"), clampf((v.y + 1.0) / 4.0, 0, 1)) if v.y > -1 else M.mix(M.state("top"), M.state("fall"), clampf((-1.0 - v.y) / 7.0, 0, 1)); if v.y < -14: o2 = M.mix(o2, M.state("dive"), clampf((-14.0 - v.y) / 8.0, 0, 1) * clampf(fv / 10.0, 0, 1))
	if v.y < -5: o2[M.AT.A + 1] += 10.0 * sin(time * 17.0); o2[M.AT.B + 1] += 10.0 * cos(time * 15.0)
	return ["air", o2, 0.14]
var lies := 0.0; var snap_t := -1.0      # how far the flying kick lies over; since when the needle goes through the rope
func _settled() -> PackedFloat32Array:
	var o := cur.duplicate(); for i in [2, 3, 4]: o[i] = wrapf(o[i], -180.0, 180.0)
	return o

# ------------------------------------------------------------------ every picture
func tick(dt: float, time: float, pl, at: Vector2) -> void:
	if crown_n and crown_t < 1.0: crown_t += maxf(dt, 0.008); var cu := clampf(crown_t / 0.55, 0, 1); crown_n.scale = Vector3.ONE * (1.0 + 1.6 * (1.0 - cu) * (1.0 - cu)); crown_n.position.y = 0.27 + 1.2 * (1.0 - cu) * (1.0 - cu)      # it falls on his head
	near = lerpf(near, front, 1 - exp(-22 * dt)); position = Vector3(at.x, at.y, near + base_z); var v: Vector2 = pl.v; visible = not pl.dead; needle.visible = visible; var face: float = pl.face; low = at.y - T.HY if pl.ground else -999.0
	if pl.a and absf(v.x) > 2.5: face = signf(v.x)
	if pl.hit_t >= 0 and absf(pl.hit_dir.x) > 0.25: face = signf(pl.hit_dir.x)
	squash = lerpf(squash, 0, 1 - exp(-13 * dt)); hurt = maxf(0, hurt - dt); loose = maxf(0, loose - dt); brace = maxf(0, brace - dt * 3.2); blink -= dt; if blink < -0.12: blink = 1.5 + randf() * 3.0
	var ax := clampf((v.x - was_v.x) / maxf(dt, 0.001), -80, 80) if dt > 0.002 else 0.0; was_v = v; push_x = lerpf(push_x, ax * face, 1 - exp(-10 * dt))
	if had and pl.a == null and not pl.ground:
		loose = 0.34; if v.length() > 13.0 and v.y > 2.0 and pl.hit_t < 0 and pl.zip_t <= 0: flip = 0.001; flip_l = 0.52      # a good release: he turns over once
	had = pl.a != null; if pl.ground or pl.a or pl.hit_t >= 0 or pl.dash_t > 0 or pl.zip_t > 0 or pl.wv.q: flip = 0.0
	if signf(side) != face: _swap(); side = face
	if snap_t >= 0.0:
		snap_t += dt; if snap_t > 0.34 or pl.hit_t >= 0.0 and pl.id != "snip" or pl.ground and pl.hit_t < 0.0 or pl.a: snap_t = -1.0
	elif pl.id == "snip" and pl.hit_t > pl._up() and pl.who and absf(pl.who.x - pl.p.x) < 4.4: snap_t = 0.0
	var c := _choose(pl, dt, time, v); var want: PackedFloat32Array = c[1]
	var dives: bool = pl.id in ["flykick", "dive"] and pl.hit_t > pl._up() * 0.8 and not pl.hit_done; lies = lerpf(lies, clampf(-rad_to_deg(atan2(pl.hit_dir.y, absf(pl.hit_dir.x))), -24.0, 74.0) if dives else 0.0, 1 - exp(-(20.0 if dives else 9.0) * dt)); if absf(lies) > 0.5: want[M.AT.r + 2] += lies      # his heel points where he flies
	if flip > 0: flip += dt; var fu := flip / flip_l; if fu >= 1.0: flip = 0.0
	if flip > 0: var fu := flip / flip_l; var tuck := sin(fu * PI); want = M.mix(want, M.state("top"), tuck); want[4] += 360.0 * smoothstep(0.0, 1.0, fu) * (1.0 if v.x * face >= 0 else -1.0)
	if c[0] != key:
		var cut: bool = key == ""; key = c[0]; off_t = 0.0; off_l = maxf(0.001, c[2])
		for i in M.SIZE: off[i] = cur[i] - want[i]
		for i in M.TURNS: off[i] = wrapf(off[i], -180.0, 180.0)
		if cut and c[2] > 0: off.fill(0.0)
	off_t += dt; var w := 0.0 if off_t >= off_l * 2.2 else pow(1.0 - off_t / (off_l * 2.2), 3.0); if c[2] <= 0.0: w = 0.0
	for i in M.SIZE: cur[i] = want[i] + off[i] * w
	if absf(cur[3]) < 110.0: var tot := cur[M.AT.y] + cur[3] + cur[6] + cur[9] + cur[12]; if tot < 34.0: cur[12] += minf(34.0 - tot, 62.0)      # his face stays in the picture
	_apply(pl, dt, time, v)
	var fl: bool = pl.safe > 0 and fmod(time, 0.16) < 0.07; for m in mats: m.set_shader_parameter("blink", 1.0 if fl and pl.hearts < pl.most else 0.0)
	_weapon(pl, time, v); sail_k = move_toward(sail_k, 1.0 if "cl" in pl and pl.cl.open() else 0.0, dt * 7.0); _scarf(dt, time, skel.global_transform * (skel.get_bone_global_pose(b.chest).origin + Vector3(-0.10, 0.22, 0.0)), v)
## he turns round: near and far change their parts, the body itself stays where it is and the new pose is reached from there
func _swap() -> void:
	for i in 5: var x := cur[M.AT.A + i]; cur[M.AT.A + i] = cur[M.AT.B + i]; cur[M.AT.B + i] = x; x = cur[M.AT.L + i]; cur[M.AT.L + i] = cur[M.AT.M + i]; cur[M.AT.M + i] = x
	for k in ["r", "s", "c", "h"]: cur[M.AT[k]] *= -1.0; cur[M.AT[k] + 1] *= -1.0
	key = "~"
static func _q(ax: Vector3, deg: float) -> Quaternion: return Quaternion(ax, deg_to_rad(deg))
func _trunk(i: int) -> Quaternion: return _q(Vector3.UP, -cur[i + 1] * side) * _q(Vector3.RIGHT, cur[i] * side) * _q(Vector3.BACK, -cur[i + 2])
func _limb(i: int, zs: float) -> Quaternion: return _q(Vector3.UP, cur[i + 3] * zs) * _q(Vector3.RIGHT, -cur[i + 1] * zs) * _q(Vector3.BACK, cur[i]) * _q(Vector3.UP, cur[i + 4] * zs)
func _leg(i: int, zs: float) -> Quaternion: return _q(Vector3.UP, cur[i + 4] * zs) * _q(Vector3.RIGHT, -cur[i + 1] * zs) * _q(Vector3.BACK, cur[i])
func _apply(pl, dt: float, time: float, v: Vector2) -> void:
	var yw: float = -cur[M.AT.y] if side > 0 else -(180.0 - cur[M.AT.y]); var whirl: bool = pl.wv.q != null and pl.hit_t < 0 and not pl.wv.reeling and pl.wv.t > pl.wv.W.caught; if whirl: yw = rad_to_deg(atan2(-sin(pl.wv.ang), cos(pl.wv.ang) * pl.wv.way))      # he turns with the weight
	yaw = wrapf(yaw + wrapf(yw - yaw, -180.0, 180.0) * (1 - exp((-60.0 if whirl else -26.0) * dt)), -270.0, 90.0); root.rotation = Vector3(0, deg_to_rad(yaw), 0); turn = lerpf(turn, 0.0 if side > 0 else PI, 1 - exp(-22 * dt)); root.position.y = -T.HY
	var st := clampf(absf(v.y) * 0.006, 0, 0.13) if not pl.ground else 0.0; torso.scale = Vector3(1 + squash * 0.45 - st * 0.5, 1 - squash * 0.8 + st, 1 + squash * 0.45 - st * 0.5)
	var live: bool = pl.hit_t >= 0 and pl.hit_t > pl._up() * 0.7 and pl.hit_t < pl._up() + Kx.A[pl.id].f[1] * Kx.F + 0.03; var foot: bool = pl.id in FEET
	stretch_a = lerpf(stretch_a, 1.20 if live and not foot else 1.0, 1 - exp(-40 * dt)); stretch_l = lerpf(stretch_l, 1.28 if live and foot else 1.0, 1 - exp(-40 * dt))
	var n := 1 if side > 0 else 0; var f := 1 - n; var zn := 1.0 if n == 1 else -1.0
	skel.set_bone_pose_rotation(b.hips, _trunk(M.AT.r)); skel.set_bone_pose_rotation(b.spine, _trunk(M.AT.s)); skel.set_bone_pose_rotation(b.chest, _trunk(M.AT.c)); skel.set_bone_pose_rotation(b.head, _trunk(M.AT.h))
	for q in [[n, M.AT.A, zn, stretch_a], [f, M.AT.B, -zn, 1.0]]: skel.set_bone_pose_rotation(b["arm%d" % q[0]], _limb(q[1], q[2])); skel.set_bone_pose_rotation(b["fore%d" % q[0]], _q(Vector3.BACK, cur[q[1] + 2])); skel.set_bone_pose_scale(b["fore%d" % q[0]], Vector3(1, q[3], 1)); var hs: float = 1.0 + (q[3] - 1.0) * 1.2; skel.set_bone_pose_scale(b["hand%d" % q[0]], Vector3(hs, hs / q[3], hs))
	for q in [[n, M.AT.L, zn, stretch_l], [f, M.AT.M, -zn, 1.0]]: skel.set_bone_pose_rotation(b["leg%d" % q[0]], _leg(q[1], q[2])); skel.set_bone_pose_rotation(b["shin%d" % q[0]], _q(Vector3.BACK, -cur[q[1] + 2])); skel.set_bone_pose_scale(b["shin%d" % q[0]], Vector3(1, q[3], 1)); skel.set_bone_pose_rotation(b["foot%d" % q[0]], _q(Vector3.BACK, cur[q[1] + 3])); var hs: float = 1.0 + (q[3] - 1.0) * 1.1; skel.set_bone_pose_scale(b["foot%d" % q[0]], Vector3(hs, hs / q[3], hs))
	# he stands on his lower foot, whatever the pose is, and a foot that stands is flat
	var hip := Vector3(cur[0], 0.84 + cur[1] + foot_y, 0); skel.set_bone_pose_position(b.hips, hip)
	if pl.ground and not pl.id in ["meteor", "driver"] or pl.ground and pl.hit_t < 0:
		var y0 := skel.get_bone_global_pose(b.foot0).origin.y; var y1 := skel.get_bone_global_pose(b.foot1).origin.y; var lo := minf(y0, y1); foot_y = lerpf(foot_y, foot_y + 0.088 - lo + maxf(0.0, cur[1]), 1 - exp(-45 * dt)); hip.y = 0.84 + cur[1] + foot_y; skel.set_bone_pose_position(b.hips, hip)
		for i in 2: var k := 1.0 - clampf(((y1 if i == 1 else y0) - lo) / 0.22, 0, 1); if k > 0: var sh := skel.get_bone_global_pose(b["shin%d" % i]).basis.orthonormalized(); var id: int = b["foot%d" % i]; var flat := Basis(Vector3.UP, _heading(sh)); skel.set_bone_pose_rotation(id, skel.get_bone_pose_rotation(id).slerp(Quaternion(sh.inverse() * flat), k))
	else: foot_y = lerpf(foot_y, 0.0, 1 - exp(-16 * dt))
	# the hand that holds a thread points along it
	var to := Vector3.INF; if pl.a and pl.stun <= 0: to = Vector3(pl.a.p.x, pl.a.p.y, 0)
	elif pl.wv.q: to = Vector3(pl.wv.q.p.x, pl.wv.q.p.y, pl.wv.q.z)
	elif _rope(pl, "mark"): to = Vector3(_rope(pl, "mark").p.x, _rope(pl, "mark").p.y, 0)
	elif pl.lift_t > 0: to = global_position + Vector3(0, 6, 0)
	grip = lerpf(grip, 1.0 if to != Vector3.INF else 0.0, 1 - exp(-30 * dt))
	if to != Vector3.INF:
		var hold: Array = [f, n] if pl.wv.q and pl.hit_t < 0 else [f]
		for i in hold: var inv := skel.global_transform.affine_inverse(); var id: int = b["arm%d" % i]; var sh := skel.get_bone_global_pose(id).origin; var d := (inv * to - sh).normalized(); var pb := skel.get_bone_global_pose(b.chest).basis.orthonormalized(); var q := Quaternion(pb.inverse() * _along(d)); var u := grip * (0.75 if pl.wv.q else 1.0); skel.set_bone_pose_rotation(id, skel.get_bone_pose_rotation(id).slerp(q, u)); id = b["fore%d" % i]; skel.set_bone_pose_rotation(id, skel.get_bone_pose_rotation(id).slerp(_q(Vector3.BACK, 6.0), u))
	_hang_cloth(dt, time, v)
	var gt := skel.global_transform; hand = gt * skel.get_bone_global_pose(b["hand%d" % f]).translated_local(Vector3(0, -0.10, 0)).origin; if deep == 0.0: hand.z = near
	hand_n = gt * skel.get_bone_global_pose(b["hand%d" % n]).translated_local(Vector3(0, -0.10, 0)).origin; foot_n = gt * skel.get_bone_global_pose(b["foot%d" % n]).translated_local(Vector3(0.10, -0.05, 0)).origin
	var mad: bool = pl.hit_t >= 0 or pl.wind >= 0 or pl.wv.q != null; var wide: float = 0.10 if blink < 0 else 0.45 if hurt > 0 else 0.34 if cheer else 0.72 if mad else 1.0
	for i in 2: var e: MeshInstance3D = eyes[i]; e.scale = Vector3(1, wide, 1.25 if hurt > 0 or cheer else 1.0); e.rotation.x = lerpf(e.rotation.x, (0.5 if mad else -0.3 if hurt > 0 else 0.0) * (1.0 if i == 0 else -1.0), 0.4)
const FEET := ["drive", "trip", "heel", "axe", "swingkick", "knee", "grapple", "bounce", "hook", "bungee", "flykick", "dive"]
static func _heading(q: Basis) -> float:
	var x := q.x; if absf(x.y) > 0.95: x = q.y * -signf(x.y)
	return atan2(-x.z, x.x)
## a limb whose rest hangs down, laid along d with its elbow kept in the plane of the swing
static func _along(d: Vector3) -> Basis:
	var y := -d; var z := Vector3.BACK; if absf(y.dot(z)) > 0.95: z = Vector3.RIGHT
	var x := y.cross(z).normalized(); return Basis(x, y, x.cross(y))
## tails and the tip of the hood: each piece goes after where the world pulls it, a little later than the one before
func _hang_cloth(dt: float, time: float, v: Vector2) -> void:
	var gb := skel.global_basis.orthonormalized(); var fwd := gb.x; var wind := (Vector3(v.x, v.y, 0) if deep == 0.0 else Vector3(0, v.y, -deep)) * 0.075; var hips := gb * skel.get_bone_global_pose(b.hips).basis.orthonormalized()
	for s in 2:
		var pb := hips
		for k in 3:
			var i: int = s * 3 + k; var want := (Vector3(0, -1, 0) - fwd * (0.12 + 0.05 * k) - wind * (1.0 + 0.25 * k) + Vector3(sin(time * 6.0 + k * 1.1 + s), 0, cos(time * 5.0 + k + s * 2.0)) * (0.05 + 0.012 * v.length())).normalized(); cloth_d[i] = cloth_d[i].lerp(want, 1 - exp(-(24.0 - 6.0 * k) * dt)).normalized()
			var l: Vector3 = pb.inverse() * cloth_d[i]; l.x = minf(l.x, 0.10); l.z = clampf(l.z, -0.6, 0.6); if l.y > 0.75: l.y = 0.75
			var q := Quaternion(Vector3.DOWN, l.normalized()) if l.normalized().y < 0.999 else Quaternion.IDENTITY; skel.set_bone_pose_rotation(b["tail%d%d" % [s, k]], q); pb = pb * Basis(q)
	var hb := gb * skel.get_bone_global_pose(b.head).basis.orthonormalized()
	for k in 2: var i := 6 + k; var want := (-fwd * 0.8 + Vector3(0, -0.45, 0) - wind * 1.1 + Vector3(0, 0.08 * sin(time * 7.0 - k), 0)).normalized(); cloth_d[i] = cloth_d[i].lerp(want, 1 - exp(-(20.0 - 7.0 * k) * dt)).normalized(); var l: Vector3 = hb.inverse() * cloth_d[i]; l.x = minf(l.x, -0.25); var q := Quaternion(Vector3.LEFT, l.normalized()); skel.set_bone_pose_rotation(b["hood%d" % (k + 1)], q); hb = hb * Basis(q)

# ------------------------------------------------------------------ what he strikes with
## the needle on its thread: from which angle to which it flies (degrees round him, 0 = where the blow goes), how much of the reach, how far it swings towards the eye
const DART := {"upper": [-104, 84, 1.0, 0.8], "through": [0, 0, 1.0, 0.0], "toss": [40, -160, 0.7, 1.0], "lash": [128, -30, 1.0, 0.9], "twin": [-120, 48, 1.0, -0.9], "cross": [118, -42, 1.0, 0.5], "heavy": [205, -34, 1.0, 1.2], "counter": [14, -4, 1.0, 0.2], "rise": [-120, 62, 1.0, 0.7], "air": [130, -48, 1.0, 0.8], "snip": [150, -50, 1.25, 1.0], "orbit": [170, -190, 0.95, 2.2], "cyclone": [200, -520, 0.62, 1.6], "bounce": [0, 0, 1.0, 0.0], "sling": [0, -720, 0.5, 0.0], "break": [0, 0, 0.75, 0.0]}
const REEL := ["yoyo", "world", "meteor", "hammer"]
var blade := MeshInstance3D.new(); var blade_im := ImmediateMesh.new()
func _path(id: String, s: float, reach: float, aim: float, flip_: float) -> Vector3:
	var d: Array = DART[id]; var u := smoothstep(0.0, 1.0, s); var a := aim + deg_to_rad(lerpf(d[0], d[1], u)) * flip_; var r: float = reach * d[2] * 0.96 * (0.55 + 0.45 * smoothstep(0.0, 0.45, s)); return Vector3(cos(a) * r, sin(a) * r, sin(u * PI) * d[3] + 0.35)
func _weapon(pl, _time: float, v: Vector2) -> void:
	blade_im.clear_surfaces(); var n := 1 if side > 0 else 0; var c := global_position + Vector3(0, 0.05, 0); var id: String = pl.id if pl.hit_t >= 0 else "snip" if snap_t >= 0.0 else ""; var up: float = pl._up() if id != "" and pl.hit_t >= 0.0 else 1.0; var o: Dictionary = Kx.A[id] if id != "" else {}; var began := false
	var hb := skel.global_transform * skel.get_bone_global_pose(b["hand%d" % n]); var hq := hb.basis.orthonormalized(); var na := deg_to_rad(cur[M.AT.n]); var dir := (hq * Vector3(cos(na), sin(na), 0)).normalized(); var at := hand_n; var out := 0.0
	if DART.has(id):
		var live: float = o.f[1] * Kx.F; var t0: float = up * 0.62; var s := clampf((pl.hit_t - t0) / (up + live - t0), 0, 1); if id == "snip": s = clampf(snap_t / 0.13, 0.0, 1.0)      # drawn back while he flies, one snap at the rope
		var home := clampf((pl.hit_t - up - live) / maxf(0.03, o.f[2] * Kx.F * 0.55), 0, 1); var aim: float = pl.hit_dir.angle(); var fl := 1.0 if pl.hit_dir.x >= -0.01 else -1.0
		if id == "snip" and snap_t >= 0.0: home = clampf((snap_t - 0.18) / 0.14, 0.0, 1.0)
		if (pl.hit_t > t0 or id == "snip") and home < 1.0 and (id != "snip" or s > 0.0):
			var p := _path(id, s, o.reach, aim, fl); out = 1.0 - home; var tip := c + p; tip.y = maxf(tip.y, low + 0.06); at = hand_n.lerp(tip, 1.0 - home * home * (3 - 2 * home)); dir = (at - hand_n).normalized() if at.distance_to(hand_n) > 0.3 else dir
			var pts := []; var tail := maxf(0.0, s - 0.55); var fade := 1.0 - smoothstep(0.0, 0.5, home)
			for i in 15: var q := _path(id, lerpf(tail, s, i / 14.0), o.reach, aim, fl); pts.append([Vector3(q.x, maxf(q.y, low - c.y + 0.05), q.z) + c, c + Vector3(q.x, maxf(q.y, low - c.y + 0.05), q.z) * 0.60, pow(i / 14.0, 1.4)])
			if DART[id][0] != DART[id][1] and s > 0.05: began = _swathe(pts, fade, began)
			var bow := -deg_to_rad(DART[id][1] - DART[id][0]) * fl * 0.10 * (1.0 - s); var m := hand_n.lerp(at, 0.5); var dd := at - hand_n; m += Vector3(-dd.y, dd.x, 0) * bow; began = _string(hand_n, m, at, began, fade * 0.8 + 0.2)
	needle.global_transform = Transform3D(_point(dir) * Basis.from_scale(Vector3.ONE * root.scale.x * (1.0 + 0.55 * out)), at if out > 0 else hand_n)
	# the reel
	var on: bool = id in REEL and pl.hit_t > up * (0.25 if id == "hammer" else 0.6) and pl.hit_t < up + (o.f[1] + o.f[2] * 0.6) * Kx.F; wheel.visible = on and visible; skel.set_bone_pose_scale(b.reel, Vector3.ONE * (0.001 if on else 1.0)); skel.set_bone_pose_rotation(b.reel, _q(Vector3.BACK, spin))
	spin = fmod(spin + (900.0 if on or pl.a or pl.wv.q else 0.0) * get_process_delta_time(), 360.0)
	if on:
		var w: Vector3; var big := 1.25
		if id == "hammer": w = (hand_n + hand) / 2 + (hq * Vector3.DOWN) * 0.62; w.z = maxf(w.z, near + 0.3); big = 1.9 if pl.hit_t > up * 0.6 else 1.4
		elif id == "meteor": w = Vector3(global_position.x, global_position.y - T.HY + 0.10, near + 0.05); big = 1.9
		else: var q: Vector2 = pl.wv.spool() if pl.hit_t >= up else Vector2(hand_n.x, hand_n.y); w = Vector3(q.x, q.y, near + 0.4); big = 1.55
		wheel.global_transform = Transform3D(Basis(Vector3.BACK, deg_to_rad(-spin * side)) * Basis.from_scale(Vector3.ONE * root.scale.x * big), w)
		if id != "meteor": var m := hand_n.lerp(w, 0.5) + Vector3(0, 0.12, 0); began = _string(hand_n, m, w, began, 1.0)
		trail.push_front(w)
	elif id in FEET and pl.hit_t > up * 0.5 and pl.hit_t < up + o.f[1] * Kx.F + 0.05: trail.push_front(foot_n)
	elif not trail.is_empty(): trail.pop_back(); if not trail.is_empty(): trail.pop_back()
	if trail.size() > 9: trail.resize(9)
	if trail.size() > 2: began = _ribbon(trail, 0.34 if id in REEL else 0.26, began)
	if began: blade_im.surface_end()
	blade.visible = began and visible
var spin := 0.0
static func _point(d: Vector3) -> Basis:
	var x := d; var z := Vector3.BACK; if absf(x.dot(z)) > 0.97: z = Vector3.UP
	var y := z.cross(x).normalized(); return Basis(x, y, x.cross(y))
func _tri(a: Vector3, ca: Color, b_: Vector3, cb: Color, c: Vector3, cc: Color) -> void: blade_im.surface_set_color(ca); blade_im.surface_add_vertex(a); blade_im.surface_set_color(cb); blade_im.surface_add_vertex(b_); blade_im.surface_set_color(cc); blade_im.surface_add_vertex(c)
func _open(began: bool) -> void: if not began: blade_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
## what the needle has just swept: bright at its edge, gone where it came from
func _swathe(pts: Array, fade: float, began: bool) -> bool:
	_open(began); var no := Color(0, 0, 0, 0)
	for i in pts.size() - 1:
		var a: Array = pts[i]; var z: Array = pts[i + 1]; var ka: float = a[2] * fade; var kz: float = z[2] * fade; var ia: Vector3 = a[0].lerp(a[1], a[2]); var iz: Vector3 = z[0].lerp(z[1], z[2])
		_tri(a[0], tone * 0.62 * ka, z[0], tone * 0.62 * kz, iz, no); _tri(a[0], tone * 0.62 * ka, iz, no, ia, no); var ea: Vector3 = a[0].lerp(a[1], 0.13 * a[2]); var ez: Vector3 = z[0].lerp(z[1], 0.13 * z[2]); var wh := Color(0.9, 1.0, 1.0); _tri(a[0], wh * ka, z[0], wh * kz, ez, wh * 0.4 * kz); _tri(a[0], wh * ka, ez, wh * 0.4 * kz, ea, wh * 0.4 * ka)
	return true
func _string(a: Vector3, m: Vector3, e: Vector3, began: bool, k: float) -> bool:
	_open(began); var was := a; var c := Color(0.75, 1.0, 1.0).lerp(tone, 0.4) * k
	for i in range(1, 9): var u := i / 8.0; var q := a.lerp(m, u).lerp(m.lerp(e, u), u); var s := Vector3(was.y - q.y, q.x - was.x, 0).normalized() * 0.035; _tri(was + s, c, was - s, c, q - s, c); _tri(was + s, c, q - s, c, q + s, c); was = q
	return true
func _ribbon(l: Array, w: float, began: bool) -> bool:
	for i in l.size() - 1:
		var a: Vector3 = l[i]; var z: Vector3 = l[i + 1]; var d := a - z; if d.length() < 0.01 or d.length() > 5.0: continue
		_open(began); began = true      # only when there is something: a list that stands still leaves nothing to close
		var s := Vector3(-d.y, d.x, 0).normalized(); var ka := 1.0 - i / float(l.size() - 1); var kz := 1.0 - (i + 1) / float(l.size() - 1); var ca := Color(0.85, 1.0, 1.0).lerp(tone, minf(1.0, i * 0.35)) * 0.8 * ka; var cz := Color(0.85, 1.0, 1.0).lerp(tone, minf(1.0, (i + 1) * 0.35)) * 0.8 * kz
		_tri(a + s * w * ka, ca, a - s * w * ka, ca, z - s * w * kz, cz); _tri(a + s * w * ka, ca, z - s * w * kz, cz, z + s * w * kz, cz)
	return began
var sail_k := 0.0      # how far his scarf is open over his head (drawn in view/plus_fx.gd)
func _scarf(dt: float, time: float, at: Vector3, v: Vector2) -> void:
	scarf[0] = at; var seg := 0.17; var n := scarf.size()
	for i in range(1, n):
		var o: Vector3 = scarf[i]; var w := Vector3(sin(time * 7.0 - i * 0.7) * 1.6 - turn_sign() * 2.2, cos(time * 5.3 - i * 0.9) * 1.8 - 4.5, sin(time * 6.1 - i * 0.6) * 1.2); if deep > 0.0: w = Vector3(sin(time * 7.0 - i * 0.7) * 2.6 - v.y * 0.0, 3.4 + cos(time * 5.3 - i * 0.9) * 2.4, 6.0)
		scarf_v[i] = scarf_v[i] * maxf(0, 1 - 9 * dt) + w * dt * 9 * 0.35; scarf[i] = o + scarf_v[i] * dt
		var d: Vector3 = scarf[i] - scarf[i - 1]; var l := d.length(); if l > seg: scarf[i] = scarf[i - 1] + d / l * seg; scarf_v[i] = (scarf[i] - o) / maxf(dt, 0.001) * 0.25 + scarf_v[i] * 0.75
	cloth_im.clear_surfaces(); if not visible: return
	cloth_im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in n: var d: Vector3 = scarf[mini(i + 1, n - 1)] - scarf[maxi(i - 1, 0)]; var s := (Vector3(-d.y, d.x, 0.4) if deep == 0.0 else d.cross(Vector3(0.25, 1.0, 0.0)) * -1.0).normalized() * (0.135 * (1.0 - 0.35 * i / n) * (1.0 + 0.10 * sin(i * 1.3 - time * 6.0))); cloth_im.surface_set_normal(Vector3(0, 0.3, 1).normalized()); cloth_im.surface_set_uv(Vector2(float(i) / (n - 1), 0)); cloth_im.surface_add_vertex(scarf[i] + s); cloth_im.surface_set_normal(Vector3(0, 0.3, 1).normalized()); cloth_im.surface_set_uv(Vector2(float(i) / (n - 1), 1)); cloth_im.surface_add_vertex(scarf[i] - s)
	cloth_im.surface_end()
func turn_sign() -> float: return side
