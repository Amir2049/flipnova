extends "res://view/sky_place.gd"
# The picture of BURN HIS FLEET (sim/fleet.gd): his ships in halves that break, guns, powder, kites, balls, the crew (one call for each kind), the wall of fire, the fleet far away. Models: tools/blender/fleet.py. The sea, the clouds, the moon and the whale are those of THE STOLEN SKY. Only reads.
const FLEET_M := preload("res://models/fleet.glb"); const DOLL := preload("res://shaders/doll.gdshader"); const FIRE_ := preload("res://shaders/war_fire.gdshader"); const Blasts := preload("res://view/blasts.gd")
const KINDS := ["rag", "gunner", "boom", "thorn", "tailor"]; const MANY := 40
var blasts: Node3D; var part := []; var gun_ := []; var kite_ := []; var heart_ := []; var shot_ := []; var big: Node3D; var great_n: Node3D; var great_k := 0.0; var crew := {}; var acts := {}; var powder := MultiMesh.new(); var no_ring: Node3D; var im := ImmediateMesh.new(); var aim_m: ShaderMaterial; var glow_m: ShaderMaterial; var streaks_ := []; var fire_ := []; var far_mm := MultiMesh.new(); var far_at := []; var ship_m: ShaderMaterial; var gun_m := []; var fire_t := 0.0; var fled := 0.0; var show_ := {}; var inside := false      # inside: a film shot in the belly of a ship, its hull is not drawn
func build(world: World, _mood := 0) -> void:
	w = world; s = w.sky; rng.seed = 23; grain = _grain(); _light(); road = null; foot = blob(Vector2(1.7, 1.2), 0.42)
	for src_ in [MODEL, FLEET_M]: var src: Node = src_.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): kitm[String(n.name)] = n.mesh; if src_ == FLEET_M and n.name == "whale": break
	_whale_(); _air(); _ships_(); _crew(); _small_(); _fire_wall(); _ring()
func _ring() -> void:
	ring = _torus(0.98, 1.12, CYAN); no_ring = Node3D.new(); add_child(no_ring); var a := _torus(0.94, 1.16, RED); a.reparent(no_ring, false); a.visible = true      # red: a ring with a bar through it, so that not the colour alone says it
	var b := MeshInstance3D.new(); var q := BoxMesh.new(); q.size = Vector3(2.0, 0.20, 0.12); b.mesh = q; b.rotation.z = 0.78; b.material_override = a.material_override; b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; no_ring.add_child(b)
func _torus(a: float, b: float, c: Color) -> MeshInstance3D:
	var n := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = a; t.outer_radius = b; t.rings = 40; t.ring_segments = 6; n.mesh = t; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = c; m.no_depth_test = true; m.render_priority = 20; n.material_override = m; n.rotation.x = PI / 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); return n
func _ships_() -> void:
	ship_m = cloth({"rate": 1.1, "swing": 1.0})
	for o in s.ships:
		if o.i == 2:
			for k in 11: part.append({"n": body("sec%d" % k, ship_m), "s": o, "k": k, "c": o.solids[k].r.get_center(), "t": -1.0, "a": 0.0, "side": 1.0 if k % 2 else -1.0})
		else:
			for q in ["a", "b"]: part.append({"n": body("ship%d%s" % [o.i, q], ship_m, null, o.i != 3), "s": o, "k": -1, "c": Vector2(o.core.x, o.y - 3.0), "t": -1.0, "a": 0.0, "side": -1.0 if q == "a" else 1.0})
		if o.core == Vector2.INF: heart_.append(null); continue
		var h := Node3D.new(); add_child(h); h.position = Vector3(o.core.x, o.core.y, -1.2); var hm := cloth(); body("heart", hm, h, false); var g := light_(Color("FF6A40"), 0.0, 9.0, h, -0.8); heart_.append({"n": h, "m": hm, "g": g, "k": 0.0})
	for g in s.guns: var n := Node3D.new(); add_child(n); var gm := cloth(); var b := body("gun", gm, n); body("cradle", ship_m, n); gun_.append({"n": n, "b": b, "m": gm, "g": g, "a": PI if false else 0.0})
	great_n = Node3D.new(); add_child(great_n); great_n.position = Vector3(s.great.p.x, s.great.p.y, -2.2); var qm := cloth(); body("great", qm, great_n); gun_m = [qm]
	for q in s.KITES: var n := body("kite2" if q.size() > 2 else "kite", cloth({"hot": 0.12})); kite_.append(n)
	far_mm.transform_format = MultiMesh.TRANSFORM_3D; far_mm.mesh = kitm.far; far_mm.instance_count = 15
	for i in 15: var z := -40.0 - 46.0 * fmod(i * 0.618, 1.0); var p := Vector3(30.0 + i * 52.0, -3.0 + 16.0 * fmod(i * 0.41, 1.0), z); far_at.append(p)
	var fn := MultiMeshInstance3D.new(); fn.multimesh = far_mm; fn.material_override = cloth(); fn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; fn.custom_aabb = Kit.EVERYWHERE.grow(100.0); add_child(fn)
func _crew() -> void:
	for k in KINDS:
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = kitm[k]; mm.instance_count = MANY; for i in MANY: mm.set_instance_color(i, Color.WHITE)
		mm.visible_instance_count = 0; var m := ShaderMaterial.new(); m.shader = DOLL; m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES); m.set_shader_parameter("thorny", 1.0 if k == "thorn" else 0.0); mats.append(m)
		var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.material_override = m; n.custom_aabb = Kit.EVERYWHERE; add_child(n); crew[k] = mm
func _small_() -> void:
	powder.transform_format = MultiMesh.TRANSFORM_3D; powder.mesh = kitm.powder; powder.instance_count = 40; var n := MultiMeshInstance3D.new(); n.multimesh = powder; n.material_override = cloth({"hot": 0.15}); n.custom_aabb = Kit.EVERYWHERE; add_child(n)
	for i in 8: var q := body("shot", cloth({"hot": 0.6}), null, false); q.visible = false; shot_.append(q)
	big = body("bigshot", cloth({"hot": 0.3})); big.visible = false; var l := MeshInstance3D.new(); l.mesh = im; l.custom_aabb = Kit.EVERYWHERE; l.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(l); aim_m = line_(2, 1.2); glow_m = line_(0, 1.6); aim_m.render_priority = 15; glow_m.render_priority = 16
func _fire_wall() -> void:
	for i in 2: var m := ShaderMaterial.new(); m.shader = FIRE_; m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES); m.set_shader_parameter("layer", float(i)); m.render_priority = 12 if i == 0 else -40; var q := QuadMesh.new(); q.size = Vector2(46, 60); var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); fire_.append([n, m])
func link(b, p) -> void: blasts = Blasts.new(); add_child(blasts); blasts.setup(b, marks, p)
func fresh() -> void:
	free_t = -1.0; wave = 999.0; wake_a = 1.0; wake_b = 1.0; great_k = 0.0; streaks_.clear(); acts.clear(); fled = 0.0; if blasts: blasts.clear()
	for q in part: q.t = 99.0 if q.s.gone else -1.0
## the way he flew, for a fifth of a second
func streak(a: Vector2, b: Vector2, gold: bool) -> void: streaks_.append([a, b, 0.0, gold])

# ------------------------------------------------------------------ every frame
func tick(dt: float, t: float, aim, held, me: Vector2) -> void:
	time = t; clock_sea += dt; flash = maxf(0.0, flash - dt * 3.2); if wave < 400.0: wave += dt * (60.0 + wave * 1.1)
	for m in mats: m.set_shader_parameter("clock", fmod(clock_sea, 600.0))
	hero_x = me.x; _parts(dt, me); _guns_(dt, me); _dolls(dt, me); _fly(dt, me); _lines(dt, me, aim, held); _wall_of_fire(dt, me); _whale_t(dt); if blasts: blasts.tick(dt)
	var fy: float = w.floor_under(me.x, me.y); var up := me.y - fy; foot.visible = fy > -50 and up < 9.0; if foot.visible: foot.position = Vector3(me.x, fy + 0.04, 0.1); var q := clampf((up - 0.6) / 8.0, 0, 1); foot.scale = Vector3.ONE * (1.0 + q * 0.9); foot.material_override.set_shader_parameter("power", 0.5 * (1.0 - q * 0.7))
	if free_t >= 0.0: free_t += dt
	_wall(dt)
func _parts(dt: float, me: Vector2) -> void:
	for q in part:
		var gone: bool = q.s.gone if q.k < 0 else not q.s.solids[q.k].on; if gone and q.t < 0.0: q.t = 0.0
		if not gone: q.t = -1.0
		var n: Node3D = q.n; var c: Vector2 = q.c; var near: bool = absf(c.x - eye.x) < 78.0 + (50.0 if q.k < 0 else 0.0); n.visible = near and q.t < 7.0 and not inside; if not n.visible: continue
		var o := Vector3(0, 0.10 * sin(clock_sea * 0.9 + q.s.i), 0) if q.k < 0 else Vector3(0, 0.12 * sin(clock_sea * 1.4 + q.k * 1.7), 0); var a := 0.0; var roll_ := 0.0
		if q.k >= 0 and s.sections[q.k].shake > 0.0 and q.t < 0.0: o.x += 0.14 * sin(clock_sea * 70.0 + q.k)
		if q.k < 0 and q.s.doom >= 0.0 and q.t < 0.0: var u: float = clampf(q.s.doom / 0.95, 0, 1); a = q.side * 0.10 * u * u; o.x += 0.12 * sin(clock_sea * 80.0) * u + q.side * 0.9 * u * u
		if q.t >= 0.0:
			q.t += dt; var u: float = q.t; o += Vector3(q.side * (0.9 + 1.5 * u), -1.15 * u * u - 0.4 * u, -0.5 * u) if q.k < 0 else Vector3(0.3 * q.side * u, -4.5 * u * u, -0.8 * u); a = q.side * ((0.10 + 0.16 * u + 0.05 * u * u) if q.k < 0 else 0.35 * u); roll_ = 0.05 * u * q.side
			if blasts and dt > 0.0 and u < 4.0 and randf() < dt * (7.0 if q.k < 0 else 3.0): var x: float = c.x + q.side * randf() * (22.0 if q.k < 0 else 3.0); blasts.boom(Vector2(x, c.y + randf() * 9.0 - 5.0 + o.y), 2.4 + randf() * 3.0, 0.4, 2.0)
		var b := Basis.from_euler(Vector3(roll_, 0, a)); var pv := Vector3(c.x, c.y, 0); n.transform = Transform3D(b, pv - b * pv + o)
	for i in heart_.size():
		var h = heart_[i]; if h == null: continue
		var o = s.ships[i]; h.n.visible = not o.gone and o.doom < 0.0 and absf(o.core.x - me.x) < 90.0; if not h.n.visible: continue
		h.k = move_toward(h.k, 1.0 if o.open or o.doom >= 0.0 else 0.0, dt * 2.0); var beat := pow(maxf(0.0, sin(clock_sea * (3.0 + 5.0 * h.k))), 6.0); h.n.scale = Vector3.ONE * (0.85 + 0.55 * h.k + 0.14 * beat * (0.4 + h.k)); h.n.rotation.y = 0.35 * sin(clock_sea * 0.8); h.m.set_shader_parameter("tint", Color(0.42, 0.36, 0.70).lerp(Color.WHITE, h.k)); h.m.set_shader_parameter("hot", 0.9 * h.k * (0.4 + 0.6 * beat)); h.g.material_override.set_shader_parameter("power", 0.75 * h.k + 0.4 * beat * h.k)
	for i in far_at.size(): var p: Vector3 = far_at[i]; far_mm.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(0, 0.25 * sin(i * 2.4), 0.03 * sin(clock_sea * 0.4 + i))).scaled(Vector3.ONE * (0.95 + 0.4 * fmod(i * 0.37, 1.0))), p + Vector3(-fmod(clock_sea * 0.25, 40.0), 0.8 * sin(clock_sea * 0.3 + i) - (0.0 if free_t < 0 else maxf(0.0, free_t - fmod(i * 0.41, 1.0) * 3.0) * 7.0), 0)))
func _guns_(dt: float, me: Vector2) -> void:
	for e in gun_:
		var g = e.g; var n: Node3D = e.n; n.visible = g.on and absf(g.p.x - me.x) < 60.0; if not n.visible: continue
		var tell: bool = g.st == "tell"; var to: float = Vector2(-g.d.x, -g.d.y).angle() if tell or g.t < 0.6 else 0.0; if absf(to) > PI / 2: to = to - PI * signf(to)
		var left: bool = g.d.x <= 0.0; e.a = lerp_angle(e.a, to if left else -to, 1 - exp(-10 * dt)); var kick := exp(-g.t * 7.0) * 0.8 if not tell else 0.0; var hurt := exp(-g.hit_t * 9.0)
		n.position = Vector3(g.p.x + 0.25 * hurt * sin(g.hit_t * 90.0), g.p.y - 0.15, 0.0); n.rotation.y = 0.30 if left else PI - 0.30; e.b.rotation.z = e.a; e.b.position.x = kick; e.b.scale = Vector3.ONE * (1.0 + (0.10 * sin(g.t * 40.0) if tell else 0.0)); e.m.set_shader_parameter("hot", hurt * 1.6 + (0.5 + 0.5 * sin(g.t * 26.0) if tell else 0.0) + 0.25 * (3.0 - g.hp)); e.m.set_shader_parameter("tint", Color.WHITE.lerp(Color(2.2, 0.8, 0.7), 0.25 * (3.0 - g.hp)))
	var gr = s.great; great_n.visible = gr.on and not s.ships[s.LAST].gone and me.x > 500.0; great_k = lerpf(great_k, 1.0 if gr.st == "tell" else 0.0, 1 - exp(-5 * dt)); if great_n.visible: great_n.position.x = gr.p.x + 0.12 * sin(clock_sea * 60.0) * great_k; great_n.rotation.y = 0.32; gun_m[0].set_shader_parameter("hot", 0.9 * great_k * (0.6 + 0.4 * sin(clock_sea * 20.0)))
	var k := 0; for q in s.barrels: if k < 40 and q.on and absf(q.p.x - me.x) < 60.0: var lit_: bool = q.fuse >= 0.0; powder.set_instance_transform(k, Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * (1.25 if lit_ else 1.0)), Vector3(q.p.x, q.p.y, -0.35))); k += 1
	powder.visible_instance_count = k
func _act(q) -> Dictionary:
	if not acts.has(q.id): acts[q.id] = {"arm": 0.0, "wide": 0.0, "ph": q.id * 1.3, "yaw": 0.55 if q.face < 0 else PI - 0.55, "spin": 0.0, "k": 0.0}
	return acts[q.id]
func _dolls(dt: float, me: Vector2) -> void:
	var n := {}; for k in KINDS: n[k] = 0
	for q in s.foes:
		if absf(q.p.x - eye.x) > 48.0 or n[q.kind] >= MANY: continue
		var a := _act(q); var e: float = 1.0 - exp(-14.0 * dt); var arm := 0.0; var wide: float = clampf(absf(q.v.x) / 5.0, 0.0, 1.0) * 0.75 if q.st in ["walk", "lit"] else 0.0; var hot := 2.0 * exp(-q.hit_t * 16.0); var z := 0.0; var size := 1.0; var lean := 0.0; var up := 0.0; a.ph += absf(q.v.x) * dt * 2.3 + dt * 2.0; if q.st == "walk" and wide < 0.05: wide = 0.12
		match q.kind:
			"rag": arm = {"tell": 2.6, "lunge": 0.2, "rest": -0.4}.get(q.st, 0.25); lean = {"tell": -0.18, "lunge": 0.42, "rest": 0.2}.get(q.st, 0.0); if q.st == "lunge": wide = 1.0; e = 1.0 - exp(-40.0 * dt)
			"gunner": arm = 0.9 if q.st == "rest" else 0.0; if q.st == "aim": var d: Vector2 = me - q.p; arm = clampf(atan2(d.y, absf(d.x)), -0.6, 1.2)
			"boom": if q.st == "lit": hot = maxf(hot, 0.7 + 0.7 * sin(q.t * 34.0)); size = 1.0 + 0.16 * clampf(q.t / 0.6, 0, 1)
			"thorn": arm = 1.0 if q.out else 0.0; e = 1.0 - exp(-24.0 * dt); hot = maxf(hot, 0.35 if q.out else 0.0); size = 1.12
			"tailor": arm = 2.5 if q.st == "slam_tell" else -0.2 if q.st == "rest" and q.t < 0.5 else 0.2; lean = -0.15 if q.st == "slam_tell" else 0.3 if q.st == "rest" and q.t < 0.4 else 0.0; size = 1.82
		a.arm = lerpf(a.arm, arm, e); a.wide = lerpf(a.wide, wide, e); a.k = lerpf(a.k, lean, e); a.yaw = lerp_angle(a.yaw, 0.55 if q.face < 0 else PI - 0.55, 1 - exp(-12 * dt)); var w_: float = a.wide
		if q.st == "fly": a.spin += dt * (15.0 if q.v.x < 0 else -15.0); w_ = -0.9; a.ph += dt * 26.0; hot = maxf(hot, 0.25); z = 0.6 * sin(q.id * 2.1)
		var b := Basis.from_euler(Vector3(0, 0, a.spin + a.k * (1.0 if q.face < 0 else -1.0))) * Basis.from_euler(Vector3(0, a.yaw, 0)); b = b.scaled_local(Vector3.ONE * size); var mm: MultiMesh = crew[q.kind]; mm.set_instance_transform(n[q.kind], Transform3D(b, Vector3(q.p.x, q.p.y - s.TALL[q.kind] + 0.95 * size + up, z))); mm.set_instance_custom_data(n[q.kind], Color(fmod(a.ph, TAU), a.arm, w_ if w_ != 0.0 else 0.001, hot)); n[q.kind] += 1
	for k in KINDS: crew[k].visible_instance_count = n[k]
	if acts.size() > 260: acts.clear()
func _fly(dt: float, me: Vector2) -> void:
	for i in kite_.size(): var q = s.kites[i]; var n: Node3D = kite_[i]; n.visible = q.on and absf(q.p.x - me.x) < 56.0; if n.visible: n.position = Vector3(q.p.x, q.p.y, -0.2); n.rotation = Vector3(0.12 * sin(q.t * 2.3), 0.30 * sin(q.t * 1.1), 0.12 * sin(q.t * 1.7)); n.material_override.set_shader_parameter("hot", 0.12 + (0.6 + 0.5 * sin(q.st_t * 30.0) if q.st == "tell" else 0.0))
	var k := 0
	for q in s.shells:
		if q.big or k >= shot_.size(): continue
		var n: Node3D = shot_[k]; k += 1; n.visible = true; n.position = Vector3(q.p.x, q.p.y, 0.1); n.rotation += Vector3(4, 7, 3) * dt; n.scale = Vector3.ONE * (0.62 if q.small else 1.15); if blasts and dt > 0 and randf() < dt * 34.0: blasts.put(1 if randf() < 0.5 else 0, Vector3(q.p.x, q.p.y, -0.3), 0.35 if q.small else 0.7, 0.35)
	while k < shot_.size(): shot_[k].visible = false; k += 1
	var b = s.great.ball; big.visible = b != null; if b: big.position = Vector3(b.p.x, b.p.y, 0.0); big.rotation.z += dt * (3.0 if b.spin < 0 else 9.0); big.rotation.y = -0.25; big.material_override.set_shader_parameter("hot", 0.3 + (0.8 if b.back or b.spin >= 0 else 0.0)); if blasts and dt > 0 and randf() < dt * 40.0: blasts.put(0, Vector3(b.p.x, b.p.y, -1.6), 2.0 + randf(), 0.4)
func _lines(dt: float, me: Vector2, aim, held) -> void:
	im.clear_surfaces(); var q: Dictionary = s.marked; var a = held if held and held.kind != "great" else aim if q.is_empty() else null; var on: bool = free_t < 0 and s.thru < 0.0 and show_.is_empty(); var red: bool = on and not q.is_empty() and q.red; no_ring.visible = red; ring.visible = on and not red and (not q.is_empty() or a != null and a.on)
	if red: no_ring.position = Vector3(q.p.x, q.p.y, 1.2); no_ring.scale = Vector3.ONE * (q.r * 1.05)
	elif ring.visible: var p: Vector2 = q.p if not q.is_empty() and (held == null or held.kind == "great") else a.p; ring.position = Vector3(p.x, p.y, 1.2); ring.scale = Vector3.ONE * ((q.r if not q.is_empty() else 1.1) * (1.06 + 0.06 * sin(clock_sea * 9.0)))
	for f in s.foes: if f.kind == "gunner" and f.st == "aim": _aim(f.p + Vector2(f.face * 1.2, 0.2), me, f.t / s.M.aim[s.hard()])
	for f in s.kites: if f.on and f.st == "tell": _aim(f.p + Vector2(-0.8, -0.4), me, f.st_t / s.M.aim[s.hard()])
	for f in s.rains: var u: float = clampf(f.t / s.M.rain_tell[s.hard()], 0, 1); var P := []; for i in 21: P.append(f.p + Vector2(cos(TAU * i / 20.0) * s.M.rain_r * (1.6 - 0.6 * u), 0.10 + sin(TAU * i / 20.0) * 0.45)); ribbon(im, P, func(_u): return 0.13 + 0.10 * u, Color(1.0, 0.22, 0.34), glow_m, 0.6); var y: float = f.p.y + 34.0 * (1.0 - u); ribbon(im, [Vector2(f.p.x, y), Vector2(f.p.x, y + 5.0)], func(k): return 0.65 * (1.0 - k), Color(1.0, 0.6, 0.25), glow_m, 0.2)
	for f in s.waves: var P := []; for i in 9: var k := i / 8.0; P.append(Vector2(f.x - f.d * (1.3 - 1.5 * k), f.y + 1.5 * sin(k * PI * 0.55) + 0.05)); ribbon(im, P, func(k): return 0.34 * sin(k * PI) + 0.05, Color(1.0, 0.30, 0.42), glow_m, 0.4)
	for i in range(streaks_.size() - 1, -1, -1):
		var e = streaks_[i]; e[2] += dt; var u: float = e[2] / 0.24; if u >= 1.0: streaks_.remove_at(i); continue
		var A: Vector2 = e[0].lerp(e[1], smoothstep(0.15, 1.0, u)); var P := []; for k in 7: P.append(A.lerp(e[1], k / 6.0)); if A.distance_to(e[1]) < 0.3: continue
		ribbon(im, P, func(k): return (0.85 if e[3] else 0.60) * (1.0 - u) * sin(minf(1.0, k * 1.15) * PI * 0.5), Color(1.0, 0.72, 0.22) if e[3] else CYAN, glow_m, -0.25); ribbon(im, P, func(k): return 0.22 * (1.0 - u) * k, Color(1, 1, 1), glow_m, -0.2)
func _aim(a: Vector2, b: Vector2, u: float) -> void: ribbon(im, [a, a.lerp(b, 0.5), b], func(_k): return 0.07 + 0.16 * u, Color(1.0, 0.22, 0.34, 0.55 + 0.45 * u), aim_m, 0.5)
func _wall(dt: float) -> void: super(dt); if wall: wall.set_shader_parameter("war", 1.0 - clampf(free_t / 4.0, 0, 1) if free_t >= 0.0 else 1.0); wall.set_shader_parameter("free_", 0.62 * clampf((free_t - 2.0) / 3.0, 0, 1))
func _wall_of_fire(dt: float, me: Vector2) -> void:
	var on: bool = s.storm.on and is_finite(s.storm.x); fled = move_toward(fled, 1.0 if on else 0.0, dt * 1.5)
	for i in 2:
		var n: MeshInstance3D = fire_[i][0]; var m: ShaderMaterial = fire_[i][1]; n.visible = on and me.x - s.storm.x < 60.0; if not n.visible: continue
		var z := 3.0 if i == 0 else -7.5; var k := (eye.z - z) / maxf(1.0, eye.z); var x: float = eye.x + (s.storm.x - eye.x) * k; n.position = Vector3(x - 41.0 + 23.0 - 0.8, 14.0 + (eye.y - 14.0) * 0.6, z); m.set_shader_parameter("clock", fmod(clock_sea, 600.0))
	if on and blasts and dt > 0: fire_t += dt; if fire_t > 0.11: fire_t = 0.0; blasts.put(0, Vector3(s.storm.x - 1.0 - randf() * 4.0, me.y - 6.0 + randf() * 16.0, -1.5), 2.0 + randf() * 2.4, 0.6, 0.0, 0.0, Vector3(3, 5, 0))
func _whale_t(dt: float) -> void:
	var a := float(show_.get("whale", -1.0)); whale.visible = true; whale_m.set_shader_parameter("lit", 0.9)
	if free_t >= 2.4: var u := (free_t - 2.4) / 5.6; whale.visible = u < 1.0; whale.position = Vector3(612.0 + 92.0 * u, 6.0 + 46.0 * sin(clampf(u, 0, 1) * PI), -26.0); whale.rotation.z = cos(clampf(u, 0, 1) * PI) * 0.62; return
	if free_t >= 0.0: whale.visible = false; return
	if hero_x < 14.0:
		whale.position = Vector3(-39.5, 0.10 * sin(clock_sea * 1.2) - 0.02, 0); whale.rotation.z = 0.0; if a >= 0.0: whale.position.y += 0.35 * sin(a * 9.0) * exp(-a * 1.5)
	else: var to := Vector3(eye.x - 34.0 + 16.0 * sin(clock_sea * 0.11), -13.0 + 2.0 * sin(clock_sea * 0.5) + (6.0 if eye.x > 480.0 else 0.0), -34.0); whale.position = to if whale.position.distance_to(to) > 90.0 else whale.position.lerp(to, 1 - exp(-0.7 * dt)); whale.rotation.z = 0.05 * sin(clock_sea * 0.5)      # it swims along, far behind him
