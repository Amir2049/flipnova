extends SceneTree
# (boxes that stand at one small piece and go with it are allowed: gears -6, rope pieces -1)
# IS EVERYTHING DRAWN EVERYWHERE? Whatever is written anew every frame has a box of its own; outside of it the engine leaves it out without a word. Every place he can come to must be inside.  godot --headless --path . -s tests/seen.gd
func _init() -> void:
	var w = load("res://sim/world.gd").new(); w.build(); var box: AABB = load("res://view/kit.gd").EVERYWHERE; var bad := 0; var n := 0
	for s in w.solids: for c in [s.r.position, s.r.end]: n += 1; bad += int(not box.has_point(Vector3(c.x, clampf(c.y, -120, 200), 0)))
	for a in w.anchors: n += 1; bad += int(not box.has_point(Vector3(a.p.x, a.p.y, 0)))
	var up = load("res://sim/world.gd").new(); up.build_sky(); for a in up.anchors: n += 1; bad += int(not box.has_point(Vector3(a.p.x, a.p.y, 0)))
	for q in up.solids: n += 1; bad += int(not box.has_point(Vector3(q.r.end.x, clampf(q.r.end.y, -120, 200), 0)))
	var fl = load("res://sim/world.gd").new(); fl.build_fleet(); for q in fl.anchors: n += 1; bad += int(not box.has_point(Vector3(q.p.x, q.p.y, 0)))
	for q in fl.solids: n += 1; bad += int(not box.has_point(Vector3(q.r.end.x, clampf(q.r.end.y, -120, 200), 0)))
	var du = load("res://sim/world.gd").new(); du.build_duel(); for q in du.anchors: n += 1; bad += int(not box.has_point(Vector3(q.p.x, q.p.y, 0)))
	for q in du.solids: n += 1; bad += int(not box.has_point(Vector3(q.r.end.x, clampf(q.r.end.y, -120, 200), 0)))
	var own := 0
	for f in DirAccess.get_files_at("res://view"): if f.ends_with(".gd") and f != "kit.gd": for l in FileAccess.get_file_as_string("res://view/" + f).split("\n"): if "custom_aabb" in l and not "EVERYWHERE" in l and not "mesh.get_aabb().grow" in l and not "AABB(Vector3(-6, -6, -1)" in l and not "AABB(Vector3(-1, -1, -1)" in l: own += 1; print("  a box of its own: ", f, "  ", l.left(120))
	print("%s seen: %d corners and rings, %d outside the box; %d boxes of their own" % ["ok  " if bad + own == 0 else "FAIL", n, bad, own]); quit(int(bad + own > 0))
