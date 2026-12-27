extends Node3D
# FADING SILHOUETTES of him, where a quick change of direction could be lost to the eye: the dash comes back, he lets go of a wrist, he bounces off one of them, and (4.0) behind the moves that carry him.
const N := 4; const LIFE := 0.20
var body; var sets := []; var next := 0; var rest := 0.0; var skel: Skeleton3D
func setup(who: Node3D) -> void:
	body = who; skel = who.get("skel"); var all := []; _find(who, all)
	for i in (N if skel else 2):
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_color = Color(0.30, 0.85, 1.0, 0.0); m.no_depth_test = false; var l := []; var sk = null
		if skel:      # a skeleton of its own that stays in the pose he had
			sk = Skeleton3D.new(); add_child(sk); for b in skel.get_bone_count(): sk.add_bone(skel.get_bone_name(b)); sk.set_bone_parent(b, skel.get_bone_parent(b)); sk.set_bone_rest(b, skel.get_bone_rest(b))
			var n := MeshInstance3D.new(); n.mesh = who.body.mesh; n.skin = who.body.skin; n.material_override = m; n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; sk.add_child(n); n.skeleton = NodePath(".."); sk.visible = false
		else: for q in all: var n := MeshInstance3D.new(); n.mesh = q.mesh; n.material_override = m; n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); l.append([n, q])
		sets.append({"m": m, "l": l, "t": 0.0, "sk": sk, "c": Color(0.30, 0.85, 1.0), "k": 0.34})
func _find(n: Node, all: Array) -> void:
	for c in n.get_children():
		if c is MeshInstance3D and c.mesh and not c.mesh is ImmediateMesh and not c.top_level: all.append(c)
		_find(c, all)
func leave(c := Color(0.30, 0.85, 1.0), k := 0.34, gap := 0.07) -> void:
	if rest > 0: return
	var s: Dictionary = sets[next]; next = (next + 1) % sets.size(); s.t = LIFE; s.c = c; s.k = k; rest = gap
	if s.sk:
		s.sk.visible = true; s.sk.global_transform = skel.global_transform.translated(Vector3(0, 0, -0.35)); for b in skel.get_bone_count(): s.sk.set_bone_pose_position(b, skel.get_bone_pose_position(b)); s.sk.set_bone_pose_rotation(b, skel.get_bone_pose_rotation(b)); s.sk.set_bone_pose_scale(b, skel.get_bone_pose_scale(b))
	for q in s.l: q[0].visible = q[1].is_visible_in_tree(); q[0].global_transform = q[1].global_transform.translated(Vector3(0, 0, -0.25))
func tick(dt: float) -> void:
	rest = maxf(0.0, rest - dt)
	for s in sets:
		if s.t <= 0: continue
		s.t -= dt; s.m.albedo_color = Color(s.c, s.k * clampf(s.t / LIFE, 0, 1)); if s.t <= 0: _hide(s)
func _hide(s: Dictionary) -> void:
	if s.sk: s.sk.visible = false
	for q in s.l: q[0].visible = false
