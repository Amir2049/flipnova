extends Node3D
# CINEMATIC PAINTED ACTION, what moves in it: lines of speed, the drawn star of a hard blow, a brush stroke behind the blade. Made by view/art.gd for that look alone. Reads what happens (event), never the other way round.
# A star at most every 0.4 s (nothing here may flash three times a second); FLASHES OFF takes the stars away, STREAKS OFF the lines and strokes.
const Kit := preload("res://view/kit.gd"); const BRUSH := preload("res://shaders/cine_brush.gdshader")
const HARD := {"clash_": 1, "drive_in": 1, "knot_off": 1, "boss_hit": 0, "pup_hit": 0, "guard": 1, "parry": 1, "steal": 1, "crash": 1, "clap": 1, "cut_rope": 1, "bowl": 1, "cart": 1, "break": 1, "smash": 1, "ball_hit": 1, "bungee": 1, "hooked": 1}; const STAR := 0.13; const REST := 0.40; const N := 3
var m; var sheet: ShaderMaterial; var cam: Camera3D; var star := 0.0; var rest := 0.0; var where := Vector2.ZERO; var speed := 0.0; var clock := 0.0; var strokes := []; var next := 0
func setup(main, s: ShaderMaterial, c: Camera3D, grain: Texture2D, ink: Color) -> void:
	m = main; sheet = s; cam = c
	for i in N:
		var q := MeshInstance3D.new(); q.mesh = _bow(); q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q.visible = false; q.extra_cull_margin = 4.0; var b := ShaderMaterial.new(); b.shader = BRUSH; b.set_shader_parameter("grain", grain); b.set_shader_parameter("ink", ink); b.render_priority = 1; q.material_override = b; add_child(q); strokes.append({"n": q, "b": b, "t": 9.0, "wait": 0.0, "life": 0.2})
## a bow of one radian per unit of x scale: built once, turned and scaled for every blow
func _bow() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 21: for y in 2: var x := i / 20.0; var a := lerpf(1.25, -1.25, x); st.set_uv(Vector2(x, y)); st.add_vertex(Vector3(cos(a), sin(a), 0) * (1.02 if y == 1 else 1.02 - 0.44 * pow(x, 0.7) * (1.0 - smoothstep(0.82, 1.0, x) * 0.75)))      # thin where it began, broad where the blade is, then a point
	for i in 20: for k in [0, 1, 2, 1, 3, 2]: st.add_index(i * 2 + k)
	return st.commit()
func event(e: Dictionary) -> void:
	if e.type == "swing" and m.smears(): _stroke(e); return
	if not HARD.has(e.type) or rest > 0 or not m.prefs.flash or HARD[e.type] == 0 and not (e.get("heavy", false) or e.get("last", false)): return
	star = STAR; rest = REST; where = e.get("p", m.pl.p); sheet.set_shader_parameter("seed", randf() * 60.0)
func _stroke(e: Dictionary) -> void:
	var c: Array = m.CUT.get(e.id, []); if c.is_empty() or c[0] < 2.0 or c[0] > 4.0: return
	var o: Dictionary = m.K.A[e.id]; var s: Dictionary = strokes[next]; next = (next + 1) % N; var left: bool = (e.d.x < -0.01) != (c[2] == 1); s.t = 0.0; s.wait = o.f[0] * m.K.F * (1.0 - 0.6 * m.pl.power if e.id == "heavy" else 1.0); s.life = o.f[1] * m.K.F + 0.16
	s.n.rotation.z = e.d.angle(); s.n.scale = Vector3(1.0, -1.0 if left else 1.0, 1.0) * float(o.reach) * 0.98; s.b.set_shader_parameter("seed", randf()); s.b.set_shader_parameter("tint", Color("FFC65A") if e.id in ["counter", "heavy"] else Color("BFEFF5"))
func _process(dt: float) -> void:
	var still: bool = m.paused; if still: return
	clock += dt; rest = maxf(0.0, rest - dt); star = maxf(0.0, star - dt); var pl = m.pl; var v: Vector2 = pl.v; var fast: float = smoothstep(17.0, 30.0, v.length()) if m.smears() and m.mode == "play" else 0.0; speed = move_toward(speed, fast, dt * (6.0 if fast > speed else 3.5))
	var at := Vector3(pl.p.x, pl.p.y, 0); if cam.is_position_behind(at): return
	var box := get_viewport().get_visible_rect().size; sheet.set_shader_parameter("me", cam.unproject_position(at) / box); sheet.set_shader_parameter("me_far", cam.position.z); sheet.set_shader_parameter("speed", speed * (0.4 if m.heaven else 1.0)); sheet.set_shader_parameter("at", clock); sheet.set_shader_parameter("hit", star / STAR)
	if v.length() > 6.0: sheet.set_shader_parameter("run", Vector2(v.x, -v.y).normalized())
	if star > 0: sheet.set_shader_parameter("blow", cam.unproject_position(Vector3(where.x, where.y, 0)) / box)
	for s in strokes:
		s.t += dt; var u: float = (s.t - s.wait) / s.life; s.n.visible = u >= 0.0 and u < 1.0; if not s.n.visible: continue
		s.n.position = Vector3(m.weaver.position.x, m.weaver.position.y, 0.85); s.b.set_shader_parameter("head", minf(1.0, u * 3.2 + 0.08)); s.b.set_shader_parameter("tail", smoothstep(0.35, 1.0, u) * 0.75 - 0.3); s.b.set_shader_parameter("fade", 1.0 - u * u)
