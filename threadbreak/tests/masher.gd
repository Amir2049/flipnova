extends "res://tests/duel.gd"
# godot --headless --path . -s tests/masher.gd -- EASE : two buttons and no eyes. HIT six times a second and DASH every so often, always towards him, one life. Several rhythms, several fights: how far does it get?
const GAPS := [0.45, 0.6, 0.75, 0.9, 1.1, 1.4]; const SEEDS := [9, 21, 47]
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var e := int(a[0]) if a.size() else 1; var sum := 0.0; var worst := 0; var line := ""; var c := {}
	for gap in GAPS:
		for sd in SEEDS:
			var r := mash_(gap, sd, e, c); sum += r.at; worst = maxi(worst, r.at); line += " %d(%.0f)" % [r.at, r.t]
		line += " |"
	print("EASE %d  place reached (s) at %s:%s  mean %.2f  most %d  %s" % [e, GAPS, line, sum / (GAPS.size() * SEEDS.size()), worst, c]); quit(0)
func mash_(gap: float, sd: int, e: int, c: Dictionary) -> Dictionary:
	fresh(0, e, false); s.rng.seed = sd; var t := 0.0
	while t < 90.0 and not s.over and not p.dead and s.at < 3:
		var o := hit({"hit_p": fmod(t, 0.16) < T.DT, "dash_p": fmod(t, gap) < T.DT}); o["x"] = signf(h.p.x - p.p.x) if absf(h.p.x - p.p.x) > 1.6 else 0.0
		for q in step(press(o)): if q.type in ["blow", "slip", "met", "broken", "hurt", "guarded", "threaded"]: c[q.type] = c.get(q.type, 0) + 1
		t += T.DT
	return {"at": s.at, "t": t}
