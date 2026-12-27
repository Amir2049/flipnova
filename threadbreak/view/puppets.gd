extends Node3D
# THE KING'S SMALL PUPPETS, from outside: loose limbs on strings, a blade, a bell with teeth. What they are about to do is red, like everything the king does. Only reads sim/puppets.gd. Sculpted by tools/blender/puppet.py
const Kit := preload("res://view/kit.gd"); const MODEL := preload("res://models/puppet.glb"); const RED := Color(1.0, 0.16, 0.10)
var place; var mats := {}; var hot: StandardMaterial3D; var calm: StandardMaterial3D; var mesh := {}; var pool := {"sword": [], "drop": [], "hang": [], "shield": [], "hand": []}; var bits_ := []; var im := ImmediateMesh.new(); var lines := ImmediateMesh.new(); var shade := []
class Doll:
	var n: Node3D; var body: Node3D; var head: Node3D; var arms := []; var legs := []; var blade; var eyes := []; var sway := 0.0; var sway_v := 0.0; var turn := 0.0; var id := -1; var plate; var was := Vector2.ZERO
func setup(p, from: Dictionary) -> void:
	place = p; mats = from.duplicate(); mats["steel"] = p.metal(Color("9AA4AC"), {"local": true, "panel": 0.0, "rusty": 0.05, "worn": 0.6, "metal": 0.8, "bare": Color("F2F6FA"), "rough": 0.22}); calm = Kit.lamp(Color(1.0, 0.75, 0.3), 2.0); hot = Kit.lamp(Color(1.0, 0.12, 0.06), 5.0); mats["eye"] = calm
	var src := MODEL.instantiate(); for k in ["phead", "pcoat", "parm", "pleg", "psword", "bhead", "bbell", "pshield", "whead"]: mesh[k] = src.find_child(k, true, false).mesh
	src.free()
	for q in [[im, true], [lines, false]]:
		var n := MeshInstance3D.new(); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true
		if q[1]: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.render_priority = 3
		n.mesh = q[0]; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n)
func _part(k: String, into: Node3D, eyes = null) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = mesh[k]; n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; into.add_child(n)
	for i in n.mesh.get_surface_count(): var what: String = n.mesh.surface_get_material(i).resource_name.get_slice(".", 0); n.set_surface_override_material(i, mats[what]); if what == "eye" and eyes != null: eyes.append([n, i])
	return n
func _new(kind: String) -> Doll:
	var d := Doll.new(); d.n = Node3D.new(); add_child(d.n); d.body = Node3D.new(); d.n.add_child(d.body); d.head = Node3D.new(); d.body.add_child(d.head); var tall := kind != "drop"
	d.head.position.y = 0.60 if tall else 0.66; _part("whead" if kind in ["hand", "hang"] else "phead" if tall else "bhead", d.head, d.eyes); var c := _part("pcoat" if tall else "bbell", d.body); c.position.y = 0.28 if tall else 0.34
	for s in [-1.0, 1.0]:
		var a := Node3D.new(); d.body.add_child(a); a.position = Vector3(s * (0.34 if tall else 0.46), 0.14, 0); _part("parm", a); d.arms.append(a)
		if tall: var l := Node3D.new(); d.body.add_child(l); l.position = Vector3(s * 0.14, -0.50, 0); _part("pleg", l).scale = Vector3(1, 0.60, 1); d.legs.append(l)
	if kind == "shield": d.plate = Node3D.new(); d.body.add_child(d.plate); d.plate.position = Vector3(0, -0.12, 0.62); d.plate.scale = Vector3.ONE * 1.12; _part("pshield", d.plate)
	if kind == "sword": d.blade = Node3D.new(); d.arms[1].add_child(d.blade); d.blade.position.y = -0.58; _part("psword", d.blade)
	var b: MeshInstance3D = place.blob(Vector2(2.0, 1.3), 0.7); b.reparent(self); d.n.set_meta("blob", b); return d
func _bar(m: ImmediateMesh, a: Vector3, b: Vector3, w: float, c: Color) -> void:
	var s := Vector3(a.y - b.y, b.x - a.x, 0).normalized() * w; for q in [a + s, a - s, b - s, a + s, b - s, b + s]: m.surface_set_color(c); m.surface_add_vertex(q)
## the board he hides behind: in front of him, drawn back before the push, on the floor beside him when he is open
func _shield(d: Doll, z, u: float, time: float) -> void:
	var at := Vector3(0, -0.12, 0.62); var r := Vector3.ZERO; d.arms[0].rotation = Vector3(-1.3, 0, 0.3); d.arms[1].rotation = Vector3(-1.3, 0, -0.3)
	match z.st:
		"tell": at.z = 0.62 - 0.45 * u; r.x = -0.25 * u; d.body.rotation.x = -0.2 * u; at.x = 0.04 * sin(time * 60.0) * float(u > 0.6)
		"bash": at.z = 1.15; r.x = 0.15; d.body.rotation.x = 0.35
		"open", "rest", "hurt": at = Vector3(0.75, -0.45, 0.25); r = Vector3(-0.9, 0.5, 0.4); d.arms[1].rotation.x = -0.6; d.body.rotation.x = 0.35 + 0.05 * sin(time * 7.0)
	if z.turn_t > 0: at.x += 0.05 * sin(time * 80.0)
	d.plate.position = d.plate.position.lerp(at, 0.35); d.plate.rotation = d.plate.rotation.lerp(r, 0.35)
## a body that breaks: its own head, coat and limbs fly on for a moment
func shatter(e: Dictionary, tall: bool) -> void:
	for k in (["phead", "pcoat", "parm", "parm", "pleg", "psword"] if tall else ["bhead", "bbell", "parm", "parm"]): if bits_.size() < 24:
		var n := _part(k, self); n.position = Vector3(e.p.x + randf_range(-0.3, 0.3), e.p.y + randf_range(-0.2, 0.7), randf_range(-0.2, 0.4)); bits_.append({"n": n, "v": Vector3(e.v.x * 0.35 + randf_range(-5, 5), 4 + randf() * 6 + e.v.y * 0.15, randf_range(-1.5, 2.5)), "w": Vector3(randf_range(-9, 9), randf_range(-6, 6), randf_range(-12, 12)), "t": 0.0, "lo": e.get("floor", e.p.y - 0.95) + 0.15})
## one of each once behind the curtain, so that the first one on the way does not stop the picture
func warm() -> void:
	for k in pool: var d := _new(k); pool[k].append(d); d.n.position = Vector3(-650, -30, -3)
	warm_n = 4
var warm_n := 0
func clear() -> void:
	for q in bits_: q.n.queue_free()
	bits_.clear()
func tick(dt: float, time: float, puppets, f: float) -> void:
	for i in range(bits_.size() - 1, -1, -1):
		var q: Dictionary = bits_[i]; q.t += dt; q.v.y -= 26 * dt; q.n.position += q.v * dt; q.n.rotation += q.w * dt; if q.n.position.y < q.lo and q.v.y < 0: q.n.position.y = q.lo; q.v = Vector3(q.v.x * 0.6, -q.v.y * 0.35, q.v.z * 0.6); q.w *= 0.5
		if q.t > 1.7: q.n.scale = Vector3.ONE * maxf(0.01, 1.0 - (q.t - 1.7) * 4.0)
		if q.t > 1.94: q.n.queue_free(); bits_.remove_at(i)
	if warm_n > 0: warm_n -= 1; return
	im.clear_surfaces(); lines.clear_surfaces(); var red := false; var str_ := false; var used := {}; for k in pool: used[k] = 0
	for z in puppets.list:
		var tall: bool = z.kind != "drop"; var k: int = used[z.kind]; used[z.kind] += 1; if k >= pool[z.kind].size(): pool[z.kind].append(_new(z.kind))
		var d: Doll = pool[z.kind][k]; var at: Vector2 = z.pp.lerp(z.p, f); if d.id != z.id: d.id = z.id; d.was = at; d.sway = 0.0; d.sway_v = 0.0; d.turn = z.face
		d.n.visible = true; var ax := 0.0 if dt <= 0 else clampf((at.x - d.was.x) / dt, -30, 30); d.was = at; if dt > 0: d.sway_v += (-60.0 * d.sway - 5.0 * d.sway_v - ax * 3.4) * minf(dt, 0.03); d.sway = clampf(d.sway + d.sway_v * minf(dt, 0.03), -1.1, 1.1); d.turn = lerpf(d.turn, z.face, 1 - exp(-14 * dt))
		var u := clampf(z.t / puppets.tell_of(z), 0, 1) if z.st == "tell" else 0.0; var bob := 0.06 * sin(time * 5.0 + z.id * 2.0) if z.st == "wait" else 0.0; var walk: float = clampf(absf(z.v.x) / 3.0, 0, 1) if z.st == "wait" else 0.0; var hung: bool = z.kind == "hang" and z.up(); var ph: float = time * 9.0 + z.id
		d.n.position = Vector3(at.x, at.y + bob + 0.05, 0.1); d.n.rotation = Vector3(0, d.turn * 0.95, 0); d.body.rotation = Vector3(0.10 * walk, 0, 0); d.body.position = Vector3(0, 0.0, 0); d.head.rotation = Vector3(0.10 * sin(time * 2.1 + z.id), 0.2 * sin(time * 1.3 + z.id), -d.sway * 0.4 + 0.10 * sin(time * 3.0 + z.id))
		if z.st == "fly": d.n.rotation = Vector3(0, 0, -time * 17.0 * signf(z.v.x + 0.01))
		elif z.st == "hurt": d.n.rotation.z = -0.5 * signf(z.v.x + 0.01) * (1.0 - z.t / 0.38)
		elif z.st == "limp": d.n.rotation.z = minf(1.4, z.t * 5.0)
		elif z.st == "air": d.n.rotation.z = -time * 5.0 * z.face
		elif hung: d.n.rotation.z = (z.ring.p.x - at.x) * -0.22 if z.ring else 0.0
		elif not tall and z.st == "tell" and z.lock: d.n.position.x += 0.06 * sin(time * 70.0)
		var show_hot: bool = z.st in ["tell", "cut", "fall", "bash"]; for e in d.eyes: e[0].set_surface_override_material(e[1], hot if show_hot else calm)
		var hang: float = d.sway + 0.12 * sin(time * 2.3 + z.id)
		d.arms[0].rotation = Vector3(-0.35 - 0.5 * walk * sin(ph), 0, -0.55 + hang * 0.5); d.arms[1].rotation = Vector3(-0.5 + 0.5 * walk * sin(ph), 0, 0.5 + hang * 0.5)
		if tall:
			for i in 2: d.legs[i].rotation = Vector3(0.75 * walk * sin(ph + i * PI) + 0.1, 0, hang * 0.5)
			if d.blade: d.blade.rotation = Vector3(2.2, 0, 0)
			if d.plate: _shield(d, z, u, time)
			elif z.st == "work": d.arms[0].rotation = Vector3(-1.5 + 0.6 * sin(time * 4.0), 0, 0.2); d.arms[1].rotation = Vector3(-1.5 + 0.6 * sin(time * 4.0 + 2.0), 0, -0.2); d.body.rotation.x = 0.25 + 0.12 * sin(time * 4.0)
			elif hung: d.arms[0].rotation = Vector3(0, 0, -2.7 + hang * 0.3); d.arms[1].rotation = Vector3(0, 0, 0.7 + hang); for i in 2: d.legs[i].rotation = Vector3(0.25 * sin(time * 2.0 + i * 2.0), 0, hang * 1.4)
			if not d.blade: pass
			elif z.st == "tell": d.arms[1].rotation = Vector3(-2.9 * smoothstep(0, 0.35, u) - 0.12 * sin(time * 50.0) * float(u > 0.7), 0, 0.15); d.blade.rotation.x = lerpf(2.2, 2.9, u); d.body.rotation.x = -0.28 * u; d.legs[0].rotation.x = -0.4 * u; d.legs[1].rotation.x = 0.5 * u
			elif z.st == "cut": d.arms[1].rotation = Vector3(-1.5, 0, 0.1); d.blade.rotation.x = 3.1; d.body.rotation.x = 0.55; d.legs[0].rotation.x = 1.0; d.legs[1].rotation.x = 0.7
			elif z.st == "rest": d.body.rotation.x = 0.5; d.arms[1].rotation.x = -0.6; d.blade.rotation.x = 2.8
		elif z.st in ["tell", "fall"]: for i in 2: d.arms[i].rotation = Vector3(0, 0, [-1, 1][i] * (2.4 if z.st == "fall" else 1.0 + 1.0 * u))
		var b: MeshInstance3D = d.n.get_meta("blob"); b.visible = z.st != "fly"; b.position = Vector3(at.x, z.y + 0.04, 0.1); b.scale = Vector3.ONE * clampf(1.2 - (at.y - z.y) * 0.08, 0.4, 1.0)
		# its strings: what can be cut has to be seen
		if hung and z.ring:      # its string goes over the ring he can take
			if not str_: str_ = true; lines.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			var c := Color("7E6844"); var o := Vector3(z.ring.p.x, z.ring.p.y, -0.2); _bar(lines, Vector3(at.x, at.y + 1.3, 0), o, 0.04, c); _bar(lines, o + Vector3(0, 0.5, 0), o + Vector3(0, 24, -0.4), 0.05, c * 0.8)
		elif z.kind == "hand": pass
		elif z.up():
			if not str_: str_ = true; lines.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			var c := Color("7E6844") if z.hurt_t <= 0 else Color("FFE9C0"); var top := at.y + 26.0; for q in [[Vector3(at.x, at.y + 1.45, 0.0), 0.035], [d.arms[0].global_position, 0.018], [d.arms[1].global_position, 0.018]]: _bar(lines, q[0], Vector3(at.x + (q[0].x - at.x) * 1.6, top, -0.3), q[1], c if q[1] > 0.03 else c * 0.6)
		if z.st == "tell" or z.st == "fall":
			if not red: red = true; im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			var fy: float = z.y + 0.07; var lit := 0.45 + 0.55 * u if z.st == "tell" else 1.0
			if tall:      # how far it will come
				for i in (5 if z.kind == "sword" else 3):
					var x: float = at.x + z.face * (1.3 + i * 1.25); if x < z.x0 - 0.8 or x > z.x1 + 0.8: continue
					var on_ := clampf(u * 7.0 - i, 0, 1); for s in [-1.0, 1.0]: _bar(im, Vector3(x - z.face * 0.3, z.y + 0.75 + s * 0.38, 0.9), Vector3(x, z.y + 0.75, 0.9), 0.075, RED * on_ * lit)
			else: var w := 0.75; var c := RED * (1.0 if z.lock or z.st == "fall" else 0.55 + 0.2 * sin(time * 18.0)); _bar(im, Vector3(at.x - w, fy, 1.0), Vector3(at.x + w, fy, 1.0), 0.09, c); for s in [-1.0, 1.0]: _bar(im, Vector3(at.x + s * w, fy, 1.0), Vector3(at.x + s * w, fy + 1.1, 1.0), 0.06, c)
	for q in puppets.left:      # the string of one who is gone, with its ring: still good for a moment
		if not str_: str_ = true; lines.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		var o := Vector3(q[0].p.x, q[0].p.y + 0.5, -0.2); _bar(lines, o, o + Vector3(0, 24, -0.4), 0.05, Color("7E6844") * (1.0 if q[1] > 1.5 else 0.5 + 0.4 * sin(time * 20)))
	if red: im.surface_end()
	if str_: lines.surface_end()
	for k in pool: for i in range(used[k], pool[k].size()): pool[k][i].n.visible = false; pool[k][i].n.get_meta("blob").visible = false; pool[k][i].id = -1
