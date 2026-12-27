extends RefCounted
# THE EYE ON THE CAMERA: every frame of a real fight, is what matters in the picture and is anything drawn over it?
#   needs a real window shape (xvfb): without a display Godot gives the camera a square picture and every number is wrong. bash tools/watch.sh GODOT 844x390 --touch --style=mix
var pup_n := 0; var pup_out := 0; var m; var n := 0; var out := 0; var edge := 0; var thumb := 0; var beast_n := 0; var beast_out := 0; var tell_n := 0; var tell_out := 0; var sp := []; var cam := []; var zoom := []; var rise := []; var last := Vector2.INF; var lc := Vector3.INF; var small := []; var cover := 0; var bolts := 0; var bolts_out := 0; var by := {}      # by: what it is doing -> [frames, it is outside, the place where it will strike is outside]
func look() -> void:
	if m.kind != "beast" or not m.boss.on and not m.args.has("--way") or m.pl.dead: last = Vector2.INF; lc = Vector3.INF; return
	var s: Vector2 = m.hud.size; var h: Vector2 = m.hud.on_screen(Vector3(m.pl.p.x, m.pl.p.y, 0)); var scr := Rect2(Vector2.ZERO, s); n += 1
	if not scr.has_point(h): out += 1
	elif not scr.grow(-0.07 * s.y).has_point(h): edge += 1
	if m.hud.touch: for k in m.hud.btn: if h.distance_to(m.hud.btn[k].c) < m.hud.btn[k].r: thumb += 1; break
	small.append(absf(m.hud.on_screen(Vector3(m.pl.p.x, m.pl.p.y + 1.44, 0)).y - h.y) / s.y * 100)
	var b = m.boss; var head: Vector2 = m.hud.on_screen(Vector3(b.x + b.face * b.HW, b.y + 1.8, 0)); var back: Vector2 = m.hud.on_screen(Vector3(b.x - b.face * b.HW, b.y + 1.8, 0)); beast_n += 1; var gone: bool = not scr.has_point(head) and not scr.has_point(back)
	if gone: beast_out += 1
	if b.st.begins_with("tell") or b.st == "charge": tell_n += 1; tell_out += int(gone)
	if b.st in ["spit", "slam", "sweep", "clap", "swing", "chomp", "charge"] or b.st.begins_with("tell"):
		var y: Array = by.get(b.st, [0, 0, 0]); y[0] += 1; y[1] += int(gone); if m.court and b.st in ["tell_slam", "slam", "tell_chomp", "chomp"]: y[2] += int(not scr.has_point(m.hud.on_screen(Vector3(b.tx_of(), m.w.ARENA.position.y, 0))))
		if m.court and b.st in ["tell_spit", "spit"]: y[1] -= int(gone); y[2] += int(not scr.has_point(m.hud.on_screen(Vector3(b.face_at().x, b.face_at().y, 0))))      # there it is the mouth that matters
		by[b.st] = y
	for q in m.w.puppets.alive() if m.court else []: if q.st in ["tell", "go", "fall"] and absf(q.p.x - m.pl.p.x) < 9: pup_n += 1; pup_out += int(not scr.has_point(m.hud.on_screen(Vector3(q.p.x, q.p.y, 0))))
	for q in b.bolts: bolts += 1; bolts_out += int(not scr.has_point(m.hud.on_screen(Vector3(q.p.x, q.p.y, 0))))
	if last != Vector2.INF: sp.append((h - last).length() / s.y * 60)
	if lc != Vector3.INF and pl_free(): rise.append(absf(m.cam.position.y - lc.y) * 60)
	if lc != Vector3.INF: cam.append((m.cam.position - lc).length() * 60)
	last = h; lc = m.cam.position; zoom.append(m.cam.position.z)
	for q in m.hud.pops: if q.k < 0.35 and m.hud.on_screen(q.p).distance_to(h) < 0.05 * s.y: cover += 1; break
func pl_free() -> bool: return m.pl.a == null and m.trauma <= 0.01      # off the thread, nothing shakes: every up and down of the eye is the eye itself
func say() -> void:
	var pc := func(a: float, b: float) -> String: return "%.1f %%" % (100 * a / maxf(1, b))
	for q in [sp, cam, zoom, small]: q.sort()
	print("watched %d frames: he is outside %s, in the outer edge %s, under a thumb %s, under a word %s | beast wholly outside %s, while it warns or runs %s | bolts outside %s" % [n, pc.call(out, n), pc.call(edge, n), pc.call(thumb, n), pc.call(cover, n), pc.call(beast_out, beast_n), pc.call(tell_out, tell_n), pc.call(bolts_out, bolts)])
	print("he moves over the screen %.2f heights a second (one in twenty over %.2f), camera %.1f m/s (one in twenty over %.1f, most %.1f), away %.1f to %.1f m, he is %.1f %% of the height, smallest %.1f %%" % [sp[sp.size() / 2], sp[int(sp.size() * 0.95)], cam[cam.size() / 2], cam[int(cam.size() * 0.95)], cam[-1], zoom[0], zoom[-1], small[small.size() / 2], small[0]])
	print("moves, outside, its mark outside: %s" % str(by)); print("puppets that strike near him: %d, outside %d" % [pup_n, pup_out])
	rise.sort(); if rise.size(): print("off the thread the eye moves up and down %.2f m/s in the middle, one in five over %.2f, one in twenty over %.2f" % [rise[rise.size() / 2], rise[int(rise.size() * 0.8)], rise[int(rise.size() * 0.95)]])
