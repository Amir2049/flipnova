extends Node3D
# TWO FADING SILHOUETTES of him, only where a quick change of direction could be lost to the eye: the dash comes back, he lets go of a wrist, he bounces off one of them.
const N := 2; const LIFE := 0.20
var body; var sets := []; var next := 0; var rest := 0.0
func setup(who: Node3D) -> void:
	body = who; var all := []; _find(who, all)
	for i in N:
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_color = Color(0.30, 0.85, 1.0, 0.0); m.no_depth_test = false; var l := []
		for q in all: var n := MeshInstance3D.new(); n.mesh = q.mesh; n.material_override = m; n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); l.append([n, q])
		sets.append({"m": m, "l": l, "t": 0.0})
func _find(n: Node, all: Array) -> void:
	for c in n.get_children():
		if c is MeshInstance3D and c.mesh and not c.mesh is ImmediateMesh and not c.top_level: all.append(c)
		_find(c, all)
func leave() -> void:
	if rest > 0: return
	var s: Dictionary = sets[next]; next = (next + 1) % N; s.t = LIFE; rest = 0.07
	for q in s.l: q[0].visible = q[1].is_visible_in_tree(); q[0].global_transform = q[1].global_transform.translated(Vector3(0, 0, -0.25))
func tick(dt: float) -> void:
	rest = maxf(0.0, rest - dt)
	for s in sets:
		if s.t <= 0: continue
		s.t -= dt; s.m.albedo_color.a = 0.34 * clampf(s.t / LIFE, 0, 1); if s.t <= 0: for q in s.l: q[0].visible = false
