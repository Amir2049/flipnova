extends Node3D
# THE TWO STRONG ONES from outside: BIG JAW and LADY POINT (models/strong.glb, tools/blender/strong.py), the curtains that shut them in with him, and in red what they are about to do. Only reads sim/strong.gd.
# Three strings go up from each: one for every knot he still has.
const Kit := preload("res://view/kit.gd"); const MODEL := preload("res://models/strong.glb"); const RED := Color(1.0, 0.16, 0.10); const CREAM := Color(1.0, 0.93, 0.80); const N := ["jbody", "jhead", "jjaw", "jarm", "jfore", "jleg", "jhammer", "lbody", "lhead", "lskirt", "larm", "lleg", "lneedle"]
var S; var mats := {}; var mesh := {}; var eye: ShaderMaterial; var hot; var calm; var who := {}; var eyes := []; var im := ImmediateMesh.new(); var strings := ImmediateMesh.new(); var pins := []; var drapes := []; var fall := 0.0; var blob: MeshInstance3D
var kick := Vector3.ZERO; var kick_v := Vector3.ZERO; var squash := 0.0; var turn := -1.0; var roll := 0.0; var cur := {}; var gone_t := 9.0; var gone = null; var me := Vector2.ZERO; var warm_n := 0
class Rig:
	var n: Node3D; var hips: Node3D; var body: Node3D; var head: Node3D; var jaw: Node3D; var arms := []; var fores := []; var legs := []; var tool: Node3D; var skirt: Node3D
func setup(p, from: Dictionary, velvet: Material, curtain: Mesh) -> void:
	mats = from.duplicate(); calm = mats["eye"]; hot = Kit.lamp(Color(1.0, 0.12, 0.06), 5.0); var src := MODEL.instantiate(); for k in N: mesh[k] = src.find_child(k, true, false).mesh
	src.free(); _follow(); for q in [[im, true], [strings, false]]:
		var n := MeshInstance3D.new(); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true; if q[1]: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.render_priority = 3
		n.mesh = q[0]; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n)
	who.jaw = _jaw(); who.point = _point(); for k in who: who[k].n.visible = false
	for i in 4: var n := _part("lneedle", self); n.visible = false; pins.append(n)
	for i in 2: var n := MeshInstance3D.new(); n.mesh = curtain; n.material_override = velvet; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); drapes.append(n)
	blob = p.blob(Vector2(3.6, 1.8), 0.75); blob.reparent(self)
func _part(k: String, into: Node3D) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = mesh[k]; n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; into.add_child(n)
	for i in n.mesh.get_surface_count(): var what: String = n.mesh.surface_get_material(i).resource_name.get_slice(".", 0); n.set_surface_override_material(i, mats[what]); if what == "eye": eyes.append([n, i])
	return n
func _at(into: Node3D, p: Vector3) -> Node3D: var n := Node3D.new(); into.add_child(n); n.position = p; return n
func _jaw() -> Rig:
	var r := Rig.new(); r.n = _at(self, Vector3.ZERO); r.hips = _at(r.n, Vector3.ZERO); r.body = _at(r.hips, Vector3.ZERO); _part("jbody", r.body); r.head = _at(r.body, Vector3(0, 1.36, 0.06)); _part("jhead", r.head); r.jaw = _at(r.head, Vector3(0, 0.02, 0.0)); _part("jjaw", r.jaw)
	for s in [-1.0, 1.0]:
		var a := _at(r.body, Vector3(s * 1.10, 1.10, 0)); _part("jarm", a); var f := _at(a, Vector3(0, -0.74, 0)); _part("jfore", f); r.arms.append(a); r.fores.append(f); var l := _at(r.n, Vector3(s * 0.36, -0.06, 0)); _part("jleg", l); r.legs.append(l)
	r.tool = _at(r.fores[1], Vector3(0, -0.86, 0)); _part("jhammer", r.tool); return r
func _point() -> Rig:
	var r := Rig.new(); r.n = _at(self, Vector3.ZERO); r.hips = _at(r.n, Vector3.ZERO); r.body = _at(r.hips, Vector3.ZERO); _part("lbody", r.body); r.head = _at(r.body, Vector3(0, 0.90, 0)); _part("lhead", r.head); r.skirt = _at(r.hips, Vector3(0, 0.02, 0)); _part("lskirt", r.skirt)
	for s in [-1.0, 1.0]: var a := _at(r.body, Vector3(s * 0.27, 0.70, 0)); _part("larm", a); r.arms.append(a); r.fores.append(a); var l := _at(r.n, Vector3(s * 0.11, -0.04, 0)); _part("lleg", l); r.legs.append(l)
	return r
## a lamp of the house follows whoever has the scene: a soft cone behind them, a round of light on the boards. So they stand off from the dark
var spot := Node3D.new(); const CONE := "shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled; uniform vec3 c : source_color = vec3(1.0, 0.86, 0.62); uniform float a = 0.30; uniform float flat_ = 0.0; void fragment() { vec2 q = UV - 0.5; float k = flat_ > 0.5 ? smoothstep(0.5, 0.30, length(q)) : smoothstep(0.5, 0.18, abs(q.x) / mix(0.34, 1.0, UV.y)) * mix(0.35, 1.0, UV.y); ALBEDO = c; ALPHA = k * a; }"
func _follow() -> void:
	add_child(spot); spot.visible = false
	for k in 2: var n := MeshInstance3D.new(); var g := QuadMesh.new(); g.size = Vector2(9.0, 16.0) if k == 0 else Vector2(7.6, 3.4); n.mesh = g; var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = CONE; m.set_shader_parameter("flat_", float(k)); m.set_shader_parameter("a", 0.34 if k == 0 else 0.42); n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.position = Vector3(0, 7.9, -2.6) if k == 0 else Vector3(0, 0.05, 0); n.rotation.x = 0.0 if k == 0 else -PI / 2; spot.add_child(n)
func hit(e: Dictionary) -> void: var f: float = 1.0 if e.get("heavy", false) else 0.4; kick_v += Vector3(-e.d.y * 5.0, 0, -e.d.x * 7.0) * f; squash = maxf(squash, 0.16 * f)
func down(e: Dictionary) -> void: gone = {"p": e.p, "v": e.get("v", Vector2.ZERO), "k": e.k}; gone_t = 0.0
func warm() -> void:
	for k in who: who[k].n.visible = true; who[k].n.position = Vector3(-650, -30, -3)
	warm_n = 4
func clear() -> void: gone = null; for k in who: who[k].n.visible = false
## a pose is a list of angles by name; what a pose does not name goes home. Between two poses the body takes `quick` seconds
const HOME := {"y": 0.0, "bx": 0.0, "by": 0.0, "bz": 0.0, "hx": 0.0, "hz": 0.0, "j": 0.06, "ax": -0.25, "az": -0.28, "fx": -0.35, "bax": -0.25, "baz": 0.28, "bfx": -0.95, "t": 0.45, "lx": 0.0, "lz": -0.05, "mx": 0.0, "mz": 0.05, "s": 0.0}
func _pose(z, time: float) -> Array:
	var u: float = clampf(z.t / S._need(), 0, 1) if z.st == "tell" else 0.0; var w: float = clampf(absf(z.v.x) / 2.8, 0, 1); var ph := time * 8.0; var big: bool = z.kind == "jaw"; var o := {}; var q := 0.09
	if big:
		o = {"y": 0.03 * sin(time * 3.0) + 0.07 * w * absf(sin(ph)), "bx": 0.10, "bz": 0.07 * w * sin(ph), "lx": 0.6 * w * sin(ph), "mx": -0.6 * w * sin(ph), "j": 0.08 + 0.05 * sin(time * 2.2)}
		match z.st:
			"come": o = {"ax": -0.2, "az": -1.5, "bax": -0.2, "baz": 1.5, "lx": 0.3, "mx": -0.3}
			"roar": o = {"bx": -0.30, "hx": -0.45, "j": 0.95 + 0.12 * sin(time * 40.0), "az": -1.5, "ax": -0.4, "baz": 1.5, "bax": -0.4, "bfx": -0.6, "fx": -0.6, "lz": -0.22, "mz": 0.22}
			"tell": match S.move:
				"smash": o = {"y": 0.10 * u, "bx": -0.38 * minf(1.0, u * 1.8) - 0.02 * sin(time * 60.0) * float(u > 0.7), "ax": -2.7, "az": 0.25, "fx": -0.3, "bax": -2.9, "baz": -0.15, "bfx": -0.25, "t": 2.5, "hx": -0.2, "j": 0.5 * u, "lx": -0.35, "mx": 0.3}
				"swat": o = {"y": -0.16, "bx": 0.18, "by": -1.15 * minf(1.0, u * 1.7), "bax": -1.35, "baz": 0.9, "bfx": -0.1, "t": 1.7, "ax": -0.8, "az": 0.4, "lz": -0.3, "mz": 0.3, "hx": 0.1, "j": 0.2}
				"ram": o = {"y": -0.22, "bx": 0.62, "hx": -0.5, "ax": 0.7, "az": -0.6, "bax": 0.8, "baz": 0.6, "bfx": -0.3, "t": 0.2, "lx": 0.6 * sin(time * 16.0) - 0.2, "mx": -0.3, "j": 0.35 + 0.1 * sin(time * 30.0)}
				"snap": o = {"y": -0.42 * minf(1.0, u * 2.0), "bx": -0.22, "hx": -1.0, "j": 1.15 * minf(1.0, u * 2.0), "az": -0.9, "baz": 0.9, "lz": -0.4, "mz": 0.4, "lx": -0.5, "mx": -0.5}
			"live": q = 0.03; match S.move:
				"smash": o = {"y": -0.28, "bx": 0.75, "ax": -1.1, "az": 0.3, "fx": -0.1, "bax": -1.75, "baz": -0.2, "bfx": -0.1, "t": 3.1, "hx": -0.4, "lx": -0.6, "mx": 0.5}
				"swat": o = {"y": -0.22, "bx": 0.35, "by": lerpf(-1.1, 1.5, clampf(z.t / 0.16, 0, 1)), "bax": -1.4, "baz": 0.6, "bfx": 0.0, "t": 3.0, "lz": -0.35, "mz": 0.35, "j": 0.5}
				"ram": o = {"y": 0.05 * sin(time * 40.0), "bx": 0.85, "hx": -0.65, "ax": 1.0, "az": -0.7, "bax": 1.0, "baz": 0.7, "bfx": -0.2, "t": 0.1, "lx": 1.0 * sin(time * 26.0), "mx": -1.0 * sin(time * 26.0), "j": 0.7}
				"snap": o = {"y": 0.45, "bx": -0.1, "hx": -0.85, "j": 0.0, "az": -1.9, "baz": 1.9, "lx": 0.15, "mx": 0.15}
			"rest": o = {"y": -0.26, "bx": 0.70, "hx": 0.05 + 0.05 * sin(time * 6.0), "ax": -1.4, "bax": -1.5, "baz": -0.1, "bfx": -0.1, "t": 2.8, "j": 0.35 + 0.12 * sin(time * 6.0), "lx": -0.5, "mx": 0.4} if S.move != "swat" and S.move != "snap" else {"y": -0.16, "bx": 0.45, "by": 0.7, "bax": -0.9, "bfx": -0.2, "t": 2.3, "j": 0.35, "lz": -0.3, "mz": 0.3}
			"dazed": o = {"y": -0.12, "bx": -0.18 + 0.10 * sin(time * 5.0), "bz": 0.22 * sin(time * 3.6), "hz": 0.4 * sin(time * 3.6 + 1.0), "az": -0.9, "baz": 0.9, "ax": 0.2, "bax": 0.2, "j": 0.7, "t": 0.3, "lz": -0.25, "mz": 0.25}
			"open": o = {"y": -0.50, "bx": 0.55 + 0.03 * sin(time * 5.0), "hx": 0.35, "hz": 0.18 * sin(time * 3.0), "ax": -0.75, "az": -0.15, "fx": 0.0, "bax": -1.2, "baz": 0.15, "bfx": 0.0, "t": 2.2, "j": 0.85, "lx": -1.25, "mx": 0.95}
			"snared", "hurl", "air": o = {"y": 0.0, "bx": -0.3, "az": -1.7 + 0.4 * sin(time * 13.0), "baz": 1.7 + 0.4 * cos(time * 12.0), "lx": 0.6 * sin(time * 12.0), "mx": -0.6 * sin(time * 12.0), "lz": -0.3, "mz": 0.3, "j": 1.0, "t": 0.4}
			"down": o = {"y": -0.5, "bx": 0.3, "j": 0.9, "az": -1.3, "baz": 1.3, "lx": -0.9, "mx": -0.8, "bfx": 0, "fx": 0}
	else:
		o = {"y": 0.05 * absf(sin(time * 6.0)), "ax": -0.5, "az": -1.0 + 0.1 * sin(time * 2.0), "bax": -0.4, "baz": 1.0, "lx": 0.5 * w * sin(ph * 1.4), "mx": -0.5 * w * sin(ph * 1.4) + 0.15, "hz": 0.12 * sin(time * 1.7), "s": 0.05 * sin(time * 6.0)}
		match z.st:
			"come": o = {"az": -2.6, "baz": 2.6, "lx": 0.0, "mx": -1.2}
			"roar": o = {"y": -0.18, "bx": 0.75, "ax": -0.3, "az": -1.5, "bax": -0.3, "baz": 1.5, "hx": 0.3, "lx": -0.7, "mx": 0.6}      # she curtsies
			"tell": match S.move:
				"twirl": o = {"y": -0.10 * u, "by": -1.4 * u, "ax": -1.4, "az": 0.5, "bax": -0.2, "baz": 1.5, "lx": 0.1, "mx": -0.9 * u, "mz": 0.5 * u, "bx": 0.1, "s": 0.15}
				"leap": o = {"y": -0.42 * minf(1.0, u * 2.0), "bx": 0.45, "ax": 0.9, "az": -0.4, "bax": 0.9, "baz": 0.4, "lx": -0.95, "lz": -0.25, "mx": 0.5, "mz": 0.2, "hx": -0.4}
				"pins": o = {"bx": -0.35, "ax": -2.7, "az": -0.35, "bax": -2.7, "baz": 0.35, "mx": 0.9 * u, "hx": 0.1}
			"live": q = 0.03; match S.move:
				"twirl": o = {"y": 0.12, "ax": -1.55, "az": -0.9, "bax": -1.55, "baz": 0.9, "mx": -1.55, "mz": 0.3, "s": 0.2}
				"leap": var v: float = clampf(z.t / S.N.leap_t, 0, 1); o = {"y": 0.0, "bx": 0.25, "ax": -2.4, "az": -0.3, "bax": 0.6, "baz": 0.8, "lx": lerpf(-1.4, 0.0, smoothstep(0.55, 0.95, v)), "mx": lerpf(1.3, 0.5, v), "s": -0.2}
				"pins": o = {"bx": 0.35, "ax": -1.3, "bax": -1.3, "az": 0.1, "baz": -0.1, "mx": 0.6}
			"rest": o = {"y": -0.05, "bx": 0.30 + 0.06 * sin(time * 14.0), "bz": 0.10 * sin(time * 11.0), "az": -1.5 + 0.5 * sin(time * 12.0), "baz": 1.5 + 0.5 * sin(time * 12.0 + 1.0), "mx": 0.9, "hx": 0.2}
			"flip": o = {"ax": -2.9, "bax": -2.9, "lx": -0.3, "mx": 0.3}; q = 0.03
			"open": o = {"y": -0.80, "bx": 0.62, "hx": 0.55, "ax": -0.7, "az": -0.1, "bax": -0.7, "baz": 0.1, "lx": -1.45, "lz": -0.35, "mx": 1.35, "s": 0.12}
			"snared", "hurl", "air": o = {"az": -2.0 + 0.6 * sin(time * 14.0), "baz": 2.0 + 0.6 * cos(time * 13.0), "lx": 0.9 * sin(time * 13.0), "mx": -0.9 * sin(time * 13.0), "hx": 0.4, "s": 0.4 * sin(time * 9.0)}
			"down": o = {"y": -1.1, "bx": 0.2, "az": -1.2, "baz": 1.2, "lx": -1.4, "mx": -1.3}
	return [o, q]
func tick(dt: float, time: float, strong, f: float) -> void:
	S = strong; if warm_n > 0: warm_n -= 1; return
	im.clear_surfaces(); strings.clear_surfaces(); var z = S.q; gone_t += dt; _curtains(dt, time)
	for k in who: who[k].n.visible = z != null and z.kind == k or gone != null and gone.k == k and gone_t < 1.6
	spot.visible = z != null; if z: spot.position = Vector3(lerpf(spot.position.x, z.p.x, 1.0 - exp(-7.0 * dt)) if absf(spot.position.x - z.p.x) < 30.0 else z.p.x, z.y, 0)
	blob.visible = z != null; for i in pins.size(): var on: bool = i < S.pins.size(); pins[i].visible = on; if on: pins[i].position = Vector3(S.pins[i].p.x, S.pins[i].p.y, 0.3); pins[i].rotation = Vector3(0, PI / 2 * signf(S.pins[i].v.x), 0); pins[i].scale = Vector3.ONE * 1.5
	if z == null:
		if gone and gone_t < 1.6: gone.v.y -= 20.0 * dt; gone.p += gone.v * dt * 0.6; var r: Rig = who[gone.k]; r.n.position = Vector3(gone.p.x, gone.p.y + 1.0 + gone_t * gone_t * 14.0, -gone_t * 3.0); r.n.rotation.z += dt * 9.0; r.n.scale = Vector3.ONE * maxf(0.05, 1.0 - gone_t * 0.6)      # the string he hung on takes him up into the dark
		return
	var r: Rig = who[z.kind]; var big: bool = z.kind == "jaw"; r.n.scale = Vector3.ONE; var at: Vector2 = z.pp.lerp(z.p, f); var h: float = 0.98 if big else 1.50; turn = lerpf(turn, z.face, 1 - exp(-16 * dt)) if z.st != "live" else z.face; var d := _pose(z, time); var e := 1.0 - exp(-dt / d[1]) if dt > 0 else 0.0
	for k in HOME: cur[k] = lerpf(cur.get(k, HOME[k]), d[0].get(k, HOME[k]), e)
	kick_v += (-190.0 * kick - 15.0 * kick_v) * minf(dt, 0.02); kick = (kick + kick_v * minf(dt, 0.02)).clampf(-0.8, 0.8); squash = lerpf(squash, 0.0, 1 - exp(-13 * dt)); var free: bool = z.st in ["snared", "hurl", "air"]
	r.n.position = Vector3(at.x, at.y - z.half.y + h, 0.1 + z.z); r.n.rotation = Vector3(0, turn * 1.12, 0)
	if z.st == "live" and S.move == "twirl": r.n.rotation.y = time * 34.0
	elif z.st == "flip": r.n.rotation = Vector3(0, turn * 1.2, -z.face * TAU * clampf(z.t / S.N.flip_t, 0, 1) * -1.0); r.n.position.y += 0.4
	elif z.st == "hurl": roll += dt * 14.0 * -signf(z.v.x + 0.01); r.n.rotation = Vector3(0, 0, roll); r.n.position.y = at.y
	elif z.st == "snared": var a := atan2(at.y - me.y - 0.5, at.x - me.x); r.n.rotation = Vector3(0, atan2(-z.z, absf(at.x - me.x) + 0.2) * 0.6, a + PI / 2); r.n.position.y = at.y
	elif z.st == "down": var up_: float = smoothstep(0.55, 0.95, z.t); r.n.rotation.z = 1.4 * turn * (1.0 - up_); roll = 0.0
	r.hips.position.y = cur.y; r.hips.scale = Vector3(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6); r.body.rotation = Vector3(cur.bx + kick.x, cur.by, cur.bz + kick.z * 0.7); r.head.rotation = Vector3(cur.hx + kick.x, 0, cur.hz + kick.z); if r.jaw: r.jaw.rotation.x = cur.j
	r.arms[0].rotation = Vector3(cur.ax, 0, cur.az); r.arms[1].rotation = Vector3(cur.bax, 0, cur.baz); if big: r.fores[0].rotation.x = cur.fx; r.fores[1].rotation.x = cur.bfx; r.tool.rotation.x = cur.t
	if big and z.st not in ["snared", "hurl", "come", "down"]:      # the hammer lies on the boards and not in them: turned in his fist until its head is clear, the shorter way round
		var lift := func(t: float) -> float: r.tool.rotation.x = t; return (r.tool.global_transform * Vector3(0, 1.85, 0)).y - position.y - z.y - 0.52
		for k in 24:
			var off: float = 0.12 * (k / 2 + int(k > 0) * (k % 2)) * (1 if k % 2 else -1)
			if lift.call(cur.t + off) >= 0.0: break
		r.n.position.z -= maxf(0.0, (r.tool.global_transform * Vector3(0, 1.85, 0)).z - position.z - 0.55)      # and not out over the edge of the stage
	for i in 2: r.legs[i].rotation = Vector3(cur.lx if i == 0 else cur.mx, 0, cur.lz if i == 0 else cur.mz); r.legs[i].position.y = -0.06 + cur.y * (1.0 if not big else 0.55)
	if r.skirt: r.skirt.rotation = Vector3(cur.bx * 0.5 + cur.s, time * 3.0, kick.z * 0.8)
	var angry: bool = z.st in ["tell", "live", "roar"]; for q in eyes: q[0].set_surface_override_material(q[1], hot if angry else calm)
	blob.position = Vector3(at.x, z.y + 0.04, 0.1); blob.scale = Vector3.ONE * clampf(1.2 - (at.y - z.y) * 0.06, 0.3, 1.0) * (1.0 if big else 0.6)
	strings.surface_begin(Mesh.PRIMITIVE_TRIANGLES); _bar(strings, Vector3(at.x, at.y, 0), Vector3(at.x, at.y + 0.01, 0), 0.0, RED)      # a string for every knot he still has
	for k in z.knots: var o := Vector3((k - 1) * (0.9 if big else 0.42), at.y + z.half.y * (0.5 if k != 1 else 1.0), -0.1); var c := Color("FFD06A") if z.hurt_t <= 0 else Color("FFF3D0"); _bar(strings, Vector3(at.x + o.x, o.y, o.z + z.z), Vector3(at.x + o.x * 1.7, z.y + 34.0, -0.6), 0.055, c * (0.9 if not free else 0.6))
	strings.surface_end(); _signs(z, at, time)
func _bar(m: ImmediateMesh, a: Vector3, b: Vector3, w: float, c: Color) -> void: var s := Vector3(a.y - b.y, b.x - a.x, 0).normalized() * w; for q in [a + s, a - s, b - s, a + s, b - s, b + s]: m.surface_set_color(c); m.surface_add_vertex(q)
func _chev(x: float, y: float, d: float, c: Color, h := 0.5) -> void: for s in [-1.0, 1.0]: _bar(im, Vector3(x - d * h * 0.8, y + s * h, 1.0), Vector3(x, y, 1.0), 0.085, c)
## what is about to hurt, and where: red, and always a shape as well
func _signs(z, at: Vector2, time: float) -> void:
	if z.st not in ["tell", "live"] and S.waves.is_empty(): return
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); var y: float = z.y + 0.07; _bar(im, Vector3(at.x, y, 0), Vector3(at.x, y + 0.01, 0), 0.0, RED); var u: float = clampf(z.t / S._need(), 0, 1) if z.st == "tell" else 1.0; var lit := 0.4 + 0.6 * u; var locked: bool = S.lock or z.st == "live"; var c := RED * (lit if not locked else 1.0)
	if z.st == "tell" or z.st == "live" and S.move in ["ram", "twirl", "leap"]:
		match S.move:
			"smash":
				var x0: float = at.x + z.face * 0.5; var x1: float = at.x + z.face * 4.4; _bar(im, Vector3(x0, y, 1.0), Vector3(lerpf(x0, x1, minf(1.0, u * 1.3)), y, 1.0), 0.10, c); for x in [x0, x1]: _bar(im, Vector3(x, y, 1.0), Vector3(x, y + 1.0, 1.0), 0.05, c)
				if u > 0.45: for s in [-1.0, 1.0]: for k in 3: _chev(at.x + z.face * 2.9 + s * (2.6 + k * 1.1), y + 0.42, s, c * clampf(u * 4.0 - 1.8 - k * 0.4, 0, 1), 0.3)
			"swat": for k in 4: _chev(at.x + z.face * (1.6 + k * 0.9), y + 0.95, z.face, c * clampf(u * 6.0 - k, 0, 1), 0.55)
			"ram": for k in 9: var x: float = at.x + z.face * (2.4 + k * 2.2); if x > S.at.x0 and x < S.at.x1: _chev(x, y + 1.1, z.face, c * clampf(u * 11.0 - k, 0, 1), 0.7)
			"twirl": for k in 5: var x: float = at.x + z.face * (1.6 + k * 1.7); if x > S.at.x0 and x < S.at.x1: _chev(x, y + 0.8, z.face, c * clampf(u * 7.0 - k, 0, 1), 0.42)
			"leap": var w := 1.1; _bar(im, Vector3(S.to_x - w, y, 1.0), Vector3(S.to_x + w, y, 1.0), 0.10, c); for s in [-1.0, 1.0]: _bar(im, Vector3(S.to_x + s * w, y, 1.0), Vector3(S.to_x + s * w * lerpf(2.2, 1.0, u), y + 1.5, 1.0), 0.06, c)
			"pins": for k in 3: _bar(im, Vector3(at.x + z.face * 1.2, y + 0.72 + (k - 1) * 0.16, 1.0), Vector3(at.x + z.face * (1.2 + 11.0 * u), y + 0.72 + (k - 1) * 0.16, 1.0), 0.025, c)
			"snap": for s in [-1.0, 1.0]: _bar(im, Vector3(at.x + s * 2.6, y + 1.5, 1.0), Vector3(at.x + s * 2.6, y + 4.9, 1.0), 0.05, c); for k in 3: var yy: float = y + 2.0 + k * 1.0; for q in [-1.0, 1.0]: _bar(im, Vector3(at.x + s * 1.9 + q * 0.4, yy - 0.35, 1.0), Vector3(at.x + s * 1.9, yy, 1.0), 0.075, c * clampf(u * 5.0 - k, 0, 1))
	for v in S.waves:      # a wave that runs along the boards: jump
		if v.t < 0: continue
		var k: float = 1.0 - 0.4 * v.t / S.N.wave_t; for j in 3: var x: float = v.x - v.d * j * 0.42; var hh: float = S.N.wave_h * k * (1.0 - j * 0.28); _bar(im, Vector3(x - v.d * 0.35, y, 0.9), Vector3(x + v.d * 0.12, y + hh, 0.9), 0.10, (CREAM if j == 0 else RED) * (1.0 - j * 0.2))
	im.surface_end()
## two velvet curtains come down and shut the place; when it is over they go up again
func _curtains(dt: float, time: float) -> void:
	fall = move_toward(fall, 1.0 if S.q else 0.0, dt / (0.45 if S.q else 0.9)); var a: Dictionary = S.at
	for i in 2:
		var n: MeshInstance3D = drapes[i]; n.visible = fall > 0.01 and not a.is_empty(); if not n.visible: continue
		var b := 1.0 - pow(1.0 - fall, 3.0); n.position = Vector3(a.x0 - 1.7 if i == 0 else a.x1 + 1.7, a.y + 15.0 + 17.0 * (1.0 - b), 0.2); n.rotation.z = 0.012 * sin(time * 1.3 + i * 2.0)
