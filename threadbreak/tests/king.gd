extends SceneTree
# godot --headless --path . -s tests/king.gd [-- part]   : the rules of THE PUPPET KING, one scene each
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd")
var fails := 0; var n := 0; var seen := []
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
var w; var p; var b
func make(x := 518.0) -> void:
	w = World.new(); w.king = true; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(w.hall()); p.spawn(Vector2(x, w.ARENA.position.y)); seen = []; b.wake(); run(b.n("roar") + 0.05)
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT
		for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []
		for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hurts(why: String) -> int: return seen.filter(func(e): return e.type == "hurt" and e.why == why).size()
func _init() -> void:
	var fy: float
	make(); fy = w.ARENA.position.y
	ok(b.limbs.size() == 3 and b.phase == 0 and b.hp == b.HP, "three ropes, all whole")
	ok(w.ARENA.size.y >= 28, "the hall is higher than for the old beast")
	# --- slam
	b.tell("slam", b.limbs[1]); run(b.n("tell_slam") + 0.6)
	ok(hurts("slam") == 1, "who stands still under the hand is struck")
	make(); b.tell("slam", b.limbs[1]); run(b.n("tell_slam") * 0.6); run(0.85, {"x": 1.0})
	ok(hurts("slam") == 0 and b.st == "stuck", "the mark has locked: who runs off is safe, and the hand lies there")
	var l = b.limbs[1]; p.p = l.p + Vector2(0, l.half.y + T.HY + 0.05); p.v = Vector2.ZERO; p.safe = 0; run(0.15)
	ok(p.ground and absf(p.p.y - T.HY - (l.p.y + l.half.y)) < 0.1, "he can stand on it")
	var was: float = l.hp; run(0.4, {"hit_p": true})
	ok(l.hp < was and b.limbs[0].hp == b.limbs[0].HP, "a blow from there cuts into this rope and no other")
	run(3.4, {}, "toss"); ok(got("toss") == 1 and p.v.y > 8 or p.p.y > fy + 8, "it lifts with him and throws him up, unhurt"); ok(p.hearts == T.HEARTS, "no heart for the ride")
	# --- on the floor beside it he cannot reach the rope
	make(); b.tell("slam", b.limbs[1]); run(b.n("tell_slam") * 0.6); run(0.85, {"x": 1.0}); l = b.limbs[1]; p.p = Vector2(l.p.x + l.half.x + 0.4, fy + T.HY); p.v = Vector2.ZERO; p.face = -1.0; p.safe = 9; was = l.hp; run(0.3, {"hit_p": true, "y": 0.0})
	ok(b.stg > 0, "from the floor his blade shakes the hand"); ok(was - l.hp < 6.0, "but hardly the rope")
	# --- sweep
	make(); b.tell("sweep", b.limbs[0]); run(b.n("tell_sweep") + 1.6); ok(hurts("sweep") == 1, "the sweep takes who stands in its way")
	make(); b.tell("sweep", b.limbs[0]); run(b.n("tell_sweep"), {}); while b.st == "sweep" and b.limbs[0].p.x < p.p.x - 4.6: run(T.DT)
	run(0.7, {"jump": true, "jump_p": true}); ok(hurts("sweep") == 0, "a jump at the right moment goes over it")
	make(); b.tell("sweep", b.limbs[0]); run(b.n("tell_sweep")); while b.st == "sweep" and b.limbs[0].p.x + b.limbs[0].half.x < p.p.x - 1.9: run(T.DT)
	run(0.3, {"hit_p": true}); ok(got("guard") == 1 and hurts("sweep") == 0 and b.st == "stuck", "PARRY: the hand falls flat at once")
	# --- clap
	make(); p.p.y = fy + 8; p.a = null; b.tell("clap", b.limbs[0]); var u := 0.0; while u < b.n("tell_clap") + 0.6: p.p = Vector2(b.mid, fy + 8); p.v = Vector2.ZERO; run(T.DT); u += T.DT
	ok(hurts("clap") == 1, "who stays between the two hands is clapped")
	ok(absf(b.limbs[0].p.x - b.limbs[1].p.x) < 3.0 and absf(b.limbs[0].p.y - b.limbs[1].p.y) < 0.1, "both hands hang there together (%s, %s, %s)" % [b.st, b.limbs[0].p, b.limbs[1].p])
	# --- a rope is cut
	make(); b.go("stuck", 0); b.limbs[0].p = Vector2(498, fy + 0.8); b.damage(b.limbs[0], 9999.0, "orbit", Vector2(498, fy + 4), false, Vector2.UP, {}); run(0.05)
	ok(got("cut_rope") == 1 and b.phase == 1 and b.limbs[0].cut and b.on, "one rope: that hand is dead, the fight goes on"); run(2.6)
	ok(b.limbs[0].top.on and w.anchors.any(func(a): return a.on and a.kind == "end"), "it stays as a floor, the end of the rope is a new ring")
	b.limbs[1].p = Vector2(510, fy + 0.8); b.damage(b.limbs[1], 9999.0, "orbit", Vector2(510, fy + 4), false, Vector2.UP, {}); run(4.2)
	ok(b.phase == 2 and got("head") == 1 and b.limbs[2].out, "the second rope: the head comes down")
	# --- the head
	p.p = Vector2(b.mid, fy + T.HY); p.v = Vector2.ZERO; p.safe = 0; p.hearts = 4; b.tell("swing", b.limbs[2]); run(b.n("tell_swing") + 2.2); ok(hurts("swing") == 1, "the head swings through who stands in the middle")
	ok(b.limbs[2].p.y - b.limbs[2].half.y > fy - 0.1, "never through the floor")
	var top: float = -INF; for q in 400: run(T.DT); top = maxf(top, absf(b.limbs[2].p.x - w.ARENA.get_center().x))
	ok(top < w.ARENA.size.x / 2 - 1.0, "never through the walls")
	b.damage(b.limbs[2], 9999.0, "orbit", b.limbs[2].p, false, Vector2.UP, {}); run(0.05); ok(got("boss_die") == 1 and b.hp <= 0 and b.st == "die", "the last rope: he falls")
	# --- rivets
	make(); b.go("stuck", 1); b.bolts.append({"p": p.p + Vector2(0.9, 2.2), "pp": p.p, "v": Vector2(0, -9), "mine": false, "t": 0.5}); run(0.04); run(0.2, {"hit_p": true, "y": 1.0})
	ok(got("parry") == 1, "a calm blow sends a rivet back"); var s0: float = b.stg; b.go("think", 1); run(1.6); ok(b.stg > s0 + 20 or got("fall") > 0, "it comes home into his face")
	# --- needles
	make(); b.phase = 1; b.tell("needle", b.limbs[1]); run(b.n("tell_needle") + 0.3); ok(hurts("needle") == 1, "needles on strings"); ok(w.anchors.filter(func(a): return a.on and a.kind == "string").size() >= 2, "his strings stay: rings to swing from")
	run(7.0); ok(w.anchors.filter(func(a): return a.on and a.kind == "string").is_empty(), "not for ever")
	# --- balance
	make(); b.go("think", 1); b.shove(200.0); run(0.9); ok(b.st == "stagger" and got("fall") == 1, "shaken enough, he goes limp"); ok(absf(b.limbs[1].p.y - b.limbs[1].half.y - fy) < 0.2, "and the hand lies on the floor")
	# --- tied down
	make(); b.tell("slam", b.limbs[1]); p.safe = 9; run(b.n("tell_slam") + 0.5); l = b.limbs[1]; var free := 0.0; while b.st == "stuck" or b.st == "lift": run(T.DT); free += T.DT
	make(); b.tell("slam", b.limbs[1]); p.safe = 9; run(b.n("tell_slam") + 0.5); l = b.limbs[1]; w.ties.take(w.ties.peg(l.p.x + 5, fy + 0.1)); w.ties.tie(l.ring); var tied := 0.0; while (b.st == "stuck" or b.st == "lift") and tied < 12: run(T.DT); tied += T.DT
	ok(tied > free + 0.8, "tied to the floor it stays down longer (%.1f s, not %.1f)" % [tied, free])
	# --- the hall is wide, and he comes along (3.1)
	make(); ok(w.ARENA.size.x >= 70.0, "the hall is 70 m wide or more"); p.safe = 99; p.p = Vector2(w.ARENA.end.x - 6, fy + T.HY); var cx0: float = b.cx; b.go("think", 1); var u2 := 0.0; while u2 < 6.0: p.safe = 99; p.p.x = w.ARENA.end.x - 6; run(T.DT); u2 += T.DT
	ok(b.cx > cx0 + 8.0 and b.cx <= b.mid + w.ARENA.size.x / 2 - b.N.side + 0.1, "he follows along his rails and stays off the wall (%.1f m)" % (b.cx - cx0))
	for at in [w.ARENA.position.x + 5.0, w.ARENA.end.x - 5.0]:
		make(at); b.cx = clampf(at, b.mid - 15, b.mid + 15); for l3 in b.limbs: l3.p.x = b.cx + l3.side * 12.5
		b.tell("sweep", b.limbs[0] if at > b.mid else b.limbs[1]); run(b.n("tell_sweep") + 1.6); ok(hurts("sweep") == 1, "a sweep reaches who stands near the wall at %d" % int(at))
		make(at); p.safe = 0; b.tell("slam", b.hands()[0]); run(b.n("tell_slam") + 0.6); ok(hurts("slam") == 1, "and so does a hand from above")
	# --- a string over the floor
	make(); var c3: float = b.cx; b.limbs[0].p = Vector2(b.cx - 14, fy + 3); b.tell("sweep", b.limbs[0]); p.p = Vector2(b.cx + 12, fy + 9); p.safe = 9; w.trap = {"x": b.cx + 2.0, "y": fy, "t": 9.0}; run(b.n("tell_sweep") + 1.45); ok(got("trip") == 1 and b.st == "stuck" and w.trap.is_empty(), "the sweeping hand is caught by the string over the floor"); ok(absf(b.limbs[0].p.x - c3 - 2.0) < 4.0 and b.stg >= 30, "it lies where the string was, and that shakes him")
	# --- he comes back angrier
	make(); var a0: float = b.n("tell_slam"); b.grade = 1; ok(b.n("tell_slam") < a0 * 0.95 and b.n("stuck") > 1.8, "II: quicker, but the hand still lies there long enough"); b.tell("slam", b.limbs[1]); p.safe = 99; run(b.n("tell_slam") + 0.4); ok(b.waves.size() == 2, "II: the floor shakes from the first rope on"); run(2.4); ok(seen.filter(func(e): return e.type == "tell" and e.k == "slam").size() >= 1, "II: it can fall twice")
	make(); b.grade = 2; b.last = "sweep"; b.limbs[0].p = Vector2(b.cx - 14, fy + 3); p.p = Vector2(b.cx, fy + 9); p.safe = 99; b.tell("sweep", b.limbs[0]); run(b.n("tell_sweep") + 3.2); ok(seen.filter(func(e): return e.type == "tell" and e.k == "sweep" and e.i == 1).size() == 1, "III: after one hand the other one sweeps back")
	make(); b.grade = 2; b.reset(0); ok(b.grade == 2, "a new try is against the same king")
	# --- start again
	make(); b.limbs[0].p.y = fy + 0.8; b.damage(b.limbs[0], 9999.0, "orbit", b.limbs[0].p, false, Vector2.UP, {}); run(0.1); b.damage(b.limbs[1], 100.0, "lash", b.limbs[1].p, false, Vector2.UP, {}); b.reset(b.phase); ok(b.phase == 1 and b.limbs[0].cut and b.limbs[1].hp == b.limbs[1].HP and not b.on, "he starts again with the ropes he has cut"); b.reset(); ok(b.phase == 0 and not b.limbs[0].cut and b.hp == b.HP, "a new fight has them all")
	print("king: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)
