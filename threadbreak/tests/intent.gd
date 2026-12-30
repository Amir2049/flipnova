extends SceneTree
# XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/intent.gd [-- old]   : one decision for the word and for the blow (16.0). The real game: the same swing onto the first landing with a guard and one of his ropes,
# HIT pressed at another moment every time. What the sign and the button say in the step before the press must be what the press does. "old" = the landing of 14.0 (--off=plays,kick), where the film of 14.0 showed the churn: it only prints
var bad := 0; var all := 0; var m; var old := false; var st := {"x": 0.0, "y": 0.0}; var B := {}; var seen := []
class Hand:
	var t
	func _init(x) -> void: t = x
	func input(_dt: float) -> Dictionary:
		var o: Dictionary = t.m._nothing(); o.merge(t.B, true); for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: t.B.erase(k)
		return o
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
const KIND := {"CUT": "cut", "KICK HIM": "kick", "KICK": "kick", "TAKE HIM ALONG": "ball", "TAKE ALONG": "ball"}
## one swing from the ring before it: HIT at step n after he has caught it. What was said, what came of it
func go(n: int, stick := Vector2.ZERO, long := 150) -> Dictionary:
	var w = m.w; var pl = m.pl; w.stays.mask(0); w.puppets.again(-460.0); for s in w.stays.list: s.cut = false
	var ring = null; for a in w.anchors: if a.kind == "ring" and a.on and a.p.x < -404.0 and (ring == null or a.p.x > ring.p.x): ring = a
	pl.spawn(Vector2(ring.p.x - 6.5, ring.p.y - 6.0)); pl.p = Vector2(ring.p.x - 6.0, ring.p.y - 4.0); pl.prev = pl.p; pl.v = Vector2(12, -4); pl.ground = false; pl.safe = 0.0; w.events.clear(); m.guide.sign = {}; for k in ["flykick", "ball"]: m.prefs.known.erase(k)
	B = {"x": 1.0, "y": 0.0, "thread": true, "thread_p": true}; var log_ := []; var out := {"did": "", "said": "", "word": "", "id": "", "log": log_, "loose": -1, "ended": ""}; var hit_n := -1
	for k in (long if n < 0 else n + 120):
		if pl.a and pl.p.x > pl.a.p.x + 0.72 * pl.length and pl.v.y > 0: B.thread = false; B.x = stick.x; B.y = stick.y; if out.loose < 0: out.loose = k
		if k == n: out.said = KIND.get(m.guide.sign.get("say", ""), "") if m.guide.sign.get("k", "") == "hit" else ""; out.word = KIND.get(m.hud.now_does("hit"), ""); B.hit_p = true; B.hit = true; hit_n = k; if out.loose >= 0: B.x = stick.x; B.y = stick.y
		if n >= 0 and k == n + 6: B.hit = false
		var ev := step(); log_.append([k, m.guide.sign.get("say", "") if m.guide.sign.get("k", "") == "hit" else "", m.hud.now_does("hit"), pl.id, pl.p, pl.v, "ring" if pl.a else "floor" if pl.ground else "air"])
		for e in ev:
			if hit_n >= 0 and e.type == "swing" and out.id == "": out.id = e.id
			if hit_n >= 0 and out.did == "" and e.type == "stay" and e.why != "through": out.did = "cut"
			elif hit_n >= 0 and out.did == "" and e.type in ["hooked", "pup_hit", "pup_block"]: out.did = "kick"
			elif hit_n >= 0 and out.did == "" and e.type == "ball": out.did = "ball"
			if e.type == "stay" and e.why == "through": out.ended = "through"
		if hit_n >= 0 and k > hit_n + 115 or out.did != "" : break
	B = {}; for k in 3: step()
	return out
func step() -> Array: m.heard = []; m._step(); return m.heard
func _initialize() -> void:
	old = OS.get_cmdline_user_args().has("old"); m = load("res://main.tscn").instantiate(); root.add_child(m); await process_frame; await process_frame; m.set_process(false)
	m.prefs.off = true; m.prefs.lesson = true; for k in ["thread", "again", "move", "jump", "pup"]: m.prefs.known[k] = 9
	m.args = ["--auto", "--off=plays,kick"] if old else ["--auto"]; m._clear(); m.stage_beast(); m.from = 4; m.begin_beast(); m.intro = 0.0; m.auto = true; m.pilot = Hand.new(self); m.prefs.lesson = true; m.boss.on = false
	var base := go(-1); var flips := 0; var last := ""; var say := []; for q in base.log: if q[1] != last: say.append("%.2f %s" % [q[0] / 120.0, q[1] if q[1] != "" else "-"]); last = q[1]; flips += 1
	print("signs of the swing without a press: ", ", ".join(say)); var both := 0; for q in base.log: both += int(KIND.get(q[1], "") != KIND.get(q[2], ""))
	print("steps on which sign and button say different things: %d of %d" % [both, base.log.size()]); var wrong := 0; var none := 0; var n := 0; var rows := []
	for k in range(12, base.log.size() - 4, 4):
		var r := go(k); n += 1; var is_: bool = r.said == r.did and (r.word == r.did or r.word == ""); if not is_: wrong += 1
		none += int(r.did == ""); rows.append("%.2f sign %-5s button %-5s -> %-10s %s%s" % [k / 120.0, r.said, r.word, r.id, r.did, "" if is_ else "   <<"])
	print("\n".join(rows)); print("presses: %d, not what was said: %d, nothing came of it: %d, changes of the sign: %d" % [n, wrong, none, flips])
	if not old: ok(wrong == 0, "what is said is what happens (%d of %d wrong)" % [wrong, n]); ok(both == 0, "sign and button say the same"); ok(flips <= 6, "the word does not jump about (%d)" % flips)
	print("intent: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
