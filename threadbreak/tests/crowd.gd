extends SceneTree
# godot --headless --path . -s tests/crowd.gd -- [STYLE ..]   : one flat floor, one ring, four of his men who come again as soon as all are down, 40 s. What does one habit get him?
#   launch = the stick up and HIT hammered   string = UP HIT, JUMP, HIT HIT without looking (16.0)
#   mash = walks up and hammers HIT   air = the same with JUMP   thread = taps THREAD only   loop = HIT HIT HIT THREAD without looking   full = the pilot
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Pilot := preload("res://sim/pilot.gd"); const King := preload("res://sim/king.gd"); const T := preload("res://sim/tune.gd")
const WHO := [["sword", "sword", "sword", "drop"], ["sword", "shield", "sword"], ["acro", "sword", "sword", "shield"]]; const LONG := 40.0
func _init() -> void:
	var q := OS.get_cmdline_user_args(); for how in (Array(q) if q.size() > 0 else ["mash", "air", "thread", "loop", "full"]): one(how)
	quit()
func one(how: String) -> void:
	var old := how.begins_with("old:"); if old: how = how.substr(4)      # old:mash = without the strings that hold
	for ease in [1]:
		var o := {"down": 0, "hurt": 0, "go": 0, "rooms": 0, "ripe": 0, "back": 0}; var by := {}; var moves := {}
		for r in WHO.size():
			var w := World.new(); w.king = true; w.ease = ease; if old: w.off["hold"] = true
			w.build(); var p := Player.new(); p.w = w; var b := King.new(); b.setup(w, p, 5 + r); w.again(0); p.spawn(Vector2(-280, -44)); p.numb = true; w.puppets.groups.clear(); w.strong.done = [true, true]; w.stays.list.clear()
			var pi := Pilot.new(); pi.w = w; pi.pl = p; var t := 0.0; var last := {}; var n := 0; var lb := ""; var lk := ""
			while t < LONG:
				if not w.puppets.list.any(func(z): return z.up()): n += 1; for k in WHO[r].size(): var z = w.puppets.put(WHO[r][k], clampf(p.p.x, -285, -254) + [5.0, -5.0, 8.0, -8.0][k], -44.0, -296.0, -242.0, 0.0 if WHO[r][k] == "acro" else 12.0)
				var i := {}
				if how == "full":
					i = pi.input(T.DT); var up_: Array = w.puppets.list.filter(func(z): return z.up()); var best = null; for z in up_: if best == null or absf(z.p.x - p.p.x) < absf(best.p.x - p.p.x): best = z
					if best and absf(best.p.x - p.p.x) > 8.5 and p.a == null: i.x = signf(best.p.x - p.p.x); i.jump = false; i.jump_p = false      # he does not run away from them
				else:
					i = {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; var near = null
					for z in w.puppets.list: if z.up() and z.kind != "acro" and (near == null or absf(z.p.x - p.p.x) < absf(near.p.x - p.p.x)): near = z
					if near: i.x = signf(near.p.x - p.p.x) if absf(near.p.x - p.p.x) > 1.3 else 0.0
					var u := int(t * 8.0); if how in ["mash", "air", "launch", "string"]: i.hit = int(t * 14.0) % 2 == 0
					if how in ["launch", "string"]: i.y = 1.0 if how == "launch" or u % 8 < 3 else 0.0; i.jump = how == "string" and u % 8 == 3
					if how == "air": i.jump = fmod(t, 0.9) < 0.2
					if how == "thread": i.thread = u % 3 != 0
					if how == "loop": i.hit = u % 8 in [0, 2, 4]; i.thread = u % 8 == 6
					for k in ["hit", "jump", "thread"]: i[k + "_p"] = i[k] and not last.get(k, false)
				last = i; p.p.x = clampf(p.p.x, -294.0, -243.0); p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); t += T.DT
				for e in w.events:
					if e.type == "pup_hit" and e.last: lk = e.why
					if e.type == "swing": lb = e.id; moves[lb] = moves.get(lb, 0) + 1
					if e.type == "pup_down": o.down += 1; var kk: String = e.why + "/" + lk; by[kk] = by.get(kk, 0) + 1
					if e.type == "hurt": o.hurt += 1
					if e.type == "pup_go": o.go += 1
					if e.type == "pup_ripe": o.ripe += 1
					if e.type == "pup_back": o.back += 1
				w.events.clear(); if p.dead: p.spawn(Vector2(-280, -44))
			o.rooms += n - 1
		var ks := by.keys(); ks.sort_custom(func(a, c): return by[a] > by[c])
		print("%-7s rooms %2d  down %3d  hurt %2d  strikes %3d  ripe %d back %d   by %s   kinds of blows %d" % [("old " if old else "") + how, o.rooms, o.down, o.hurt, o.go, o.ripe, o.back, str(ks.slice(0, 6).map(func(k): return "%s %d" % [k, by[k]])), moves.size()])
