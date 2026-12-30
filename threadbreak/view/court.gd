extends RefCounted
# THE PUPPET KING in words, sounds, sparks and camera. main.gd asks here first; what is not answered here is the same for every boss
var m; var was := ""; var tw := 0.0; var creak := 0.0
const HOT := Color("FF5049"); const GOLD := Color("FFD35C"); const LIGHT := Color("E88A42"); const CY := Color("64F5FF")
## one line at a time, when it can be used, never again once he has done it twice
const HINT := {
	"v_take": ["TAKE IT WITH THE THREAD", "hold %thread when it is near", "the big button when it is near", "R2 when it is near"], "v_held": ["LET GO: IT FLIES", "or %hit: over the shoulder, %dash: reel it in", "or the blade: over the shoulder", "or X / square: over the shoulder"], "v_weak": ["IT IS WEAK: ITS STRING IS YOURS", "%jump", "the arrow", "A / cross"],
	"v_draw": ["SEWN UP: PULL THE THREAD TIGHT", "%hit", "the blade", "X / square"], "v_sew": ["DASH THROUGH THEM, THEN HIT", "%dash, then %hit", "the double arrow, then the blade", "B / circle, then X / square"], "v_run": ["RUN AT IT AND HIT: FLYING KICK", "run, then %hit", "run, then the blade", "run, then X / square"],
	"hand": ["HIS HAND: OUT OF THE RED", "D, or %dash", "run, or the double arrow", "run, or B / circle"],
	"king": ["CUT THE ROPE ABOVE THE HAND", "jump on it, then %hit", "jump on it, then the blade", "jump on it, then X / square"], "lies": ["IT LIES THERE: GET ON IT, CUT!", "%jump, then %hit", "the arrow, then the blade", "A / cross, then X / square"], "stuck_": ["HIS HANDS ARE STUCK: STRIKE", "hold %thread, then %hit", "the big button, then the blade", "R2, then X / square"], "mark": ["GET OUT OF THE RED", "run, or %dash", "run, or the double arrow", "run, or B / circle"],
	"over": ["JUMP OVER IT, OR HIT ON THE GOLD STAR", "%jump or %hit", "the arrow, or the blade", "A, or X / square"], "drop": ["THEY MEET WHERE YOU ARE: DROP DOWN", "down, or let go", "thumb down, or let go", "stick down, or let go"], "bolt": ["RIVETS: ONE CALM BLOW SENDS THEM BACK", "wait for it, then %hit", "wait for it, then the blade", "wait for it, then X / square"],
	"strings": ["HIS STRINGS ARE RINGS NOW: SWING", "hold %thread", "hold the big button", "hold R2"], "face": ["THE LAST ROPE: UP ON HIS CROWN", "%jump, then hold %thread", "the arrow, then the big button", "A / cross, then hold R2"], "arc": ["SWING ABOVE HIM, OR HIT ON THE STAR", "hold %thread, or %hit", "the big button, or the blade", "R2, or X / square"], "limp": ["HE HANGS LIMP: CUT!", "%hit or left mouse", "the blade", "X / square"], "free": ["UNBOUND: THROUGH THE ROPE", "hold %hit to the end, let go", "hold the blade to the end, let go", "hold X / square to the end, let go"] }
const QUICK := 75.0; const KNOTS := [["UNTOUCHED", "nothing hit you"], ["QUICK", "under 1:15"], ["THREE WAYS", "every rope with another blow"]]
const NAMES := ["THE PUPPET KING", "THE PUPPET KING II", "THE PUPPET KING III"]
const MORE := ["", "HE IS QUICKER. EVERY HAND CAN FALL TWICE", "QUICKER STILL. ONE HAND SWEEPS, THEN THE OTHER"]
const THUMB := {"v_take": "thread", "v_held": "thread", "v_weak": "jump", "v_draw": "hit", "v_sew": "dash", "v_run": "hit", "cart": "thread", "relay": "hit", "wrist": "thread", "rail": "jump", "shield": "jump", "drum": "hit", "king": "hit", "lies": "hit", "mark": "dash", "over": "jump", "bolt": "hit", "strings": "thread", "face": "thread", "arc": "thread", "limp": "hit", "free": "hit"}
const WHY := {"ball": "ROLLED OVER", "keg": "BLOWN UP", "jaw": "FLATTENED", "swat": "SWATTED", "twirl": "SPUN OVER", "point": "STABBED", "pin": "PINNED", "club": "CLUBBED", "slam": "FLATTENED", "sweep": "SWEPT AWAY", "clap": "CLAPPED", "needle": "NEEDLE", "swing": "BOWLED OVER", "chomp": "BITTEN"}
const LOST := {"ball": ["A BALL ROLLED OVER YOU", "%hit it back, or jump on it", "the blade sends it back, or jump on it", "X / square sends it back, or jump on it"], "keg": ["HIS POWDER GOT YOU", "out of the red ring, or %hit it away", "out of the red ring, or the blade kicks it away", "out of the red ring, or X / square kicks it away"], "club": ["THE ACROBAT'S CLUB HIT YOU", "leave the red dots, or %hit it back", "leave the red dots, or the blade", "leave the red dots, or X / square"], "jaw": ["BIG JAW GOT YOU", "jump over the wave, or behind him", "jump over the wave, or behind him", "jump over the wave, or behind him"], "swat": ["HIS HAMMER SWATTED YOU", "%hit when the star is gold", "the blade when the star is gold", "X / square when the star is gold"], "twirl": ["LADY POINT SPUN YOU", "%hit when the star is gold", "the blade when the star is gold", "X / square when the star is gold"], "point": ["LADY POINT CAME DOWN ON YOU", "red floor: run, or %dash", "red floor: run, or the double arrow", "red floor: run, or B / circle"], "pin": ["A NEEDLE HIT YOU", "jump over it, or whirl someone", "jump over it, or whirl someone", "jump over it, or whirl someone"],
	"slam": ["HIS HAND CAME DOWN ON YOU", "red floor: run, or %dash", "red floor: run, or the double arrow", "red floor: run, or B / circle"], "sweep": ["HE SWEPT YOU AWAY", "jump over it, or %hit as the ring closes", "jump over it, or the blade as the ring closes", "jump over it, or X / square as the ring closes"], "clap": ["HE CLAPPED YOU", "drop down when the hands go wide", "drop down when the hands go wide", "drop down when the hands go wide"], "needle": ["A NEEDLE HIT YOU", "leave the thin red lines", "leave the thin red lines", "leave the thin red lines"], "swing": ["HIS HEAD BOWLED YOU OVER", "be above it, or %hit as the ring closes", "be above it, or the blade as the ring closes", "be above it, or X / square as the ring closes"], "chomp": ["HE BIT YOU", "red floor: run, or %dash", "red floor: run, or the double arrow", "red floor: run, or B / circle"], "bolt": ["A RIVET GOT YOU", "one calm blow sends it back", "one calm blow sends it back", "one calm blow sends it back"], "wave": ["THE SHOCK GOT YOU", "jump over it", "jump over it", "jump over it"]}
## how each blow of the lane is felt: [shake, sound, dB, pitch, second sound, its pitch, sparks]
const LANE := {"upper": [0.22, "strike", -5, 0.92, "wood", 1.15, 9], "through": [0.12, "cut", -5, 1.1, "cloth", 1.2, 6], "dive": [0.46, "foot_wood", 0, 0.82, "heavy", 0.86, 16], "toss": [0.42, "heavy", -2, 0.95, "wood", 0.85, 14]}
func teach() -> String:
	var b = m.boss; var pl = m.pl; var k: Dictionary = m.prefs.known; var new := func(q: String, n := 2) -> bool: return k.get(q, 0) < n
	if m.lost != "" and b.fight_t < 5.0 and b.st != "roar": return "lost_" + m.lost
	if b.hp <= 0 or b.st in ["roar", "phase", "head"]: return ""
	if m.pl.deaths >= 3 and b.fight_t < 7.0 and m.w.ease > 0 and new.call("easier", 1): return "easier"
	if b.st in ["think", "lift", "spit", "needle"]: var small: String = m._small(); if small != "": return small
	if pl.counter_t > 0 and new.call("counter"): return "counter"
	if pl.free_t > 0 and pl.free_t < 6.5 and new.call("break_"): return "free"
	if b.cur and b.cur.frayed and not b.cur.cut and b.st != "clap": return "r_fray"
	if b.st == "stagger" and new.call("k_limp"): return "limp"
	if b.phase >= 2 and b.st in ["think", "stuck"] and new.call("k_face"): return "face"
	if b.st == "clapped" and new.call("k_lies", 3): return "stuck_"
	if b.st == "stuck" and new.call("k_lies", 3): return "lies"
	if b.st in ["tell_slam", "tell_chomp"] and new.call("k_mark", 3): return "mark"
	if b.st in ["tell_sweep", "sweep"] and new.call("k_over"): return "over"
	if b.st == "tell_clap" and new.call("k_drop") and pl.p.y > b.fy + 2: return "drop"
	if b.st in ["tell_swing", "swing"] and new.call("k_arc"): return "arc"
	if (b.st == "tell_spit" or not b.bolts.is_empty()) and new.call("bolt"): return "bolt"
	if b.strings.any(func(q): return q.on) and new.call("k_strings"): return "strings"
	if b.fight_t < 8 and b.hp > b.HP * 0.97: return "king"
	return ""
## every step: the entrance is told by the clock of the rules, not by events
func tick(dt: float) -> void:
	var b = m.boss; var T_: float = b.n("roar"); var at := func(s: float) -> bool: return b.st == "roar" and b.t >= T_ * s and b.t - dt < T_ * s
	if at.call(0.02): m.sfx.play("creak", -4, 0.6); m.sfx.play("chain", -10, 0.7)
	if at.call(0.14): m.sfx.play("strain", -8, 0.7)
	if at.call(0.25): m.sfx.play("chain", -2, 0.8); m.sfx.play("part", -4, 0.6); m.shake(0.5, Vector2(0, 0.4)); m._grit(6); for x in [-6.0, 0.0, 6.0]: m.bits.dust(Vector2(b.cx + x, b.fy), 10, 5, 2.2)
	if at.call(0.56): m.sfx.play("roar", -1, 0.72); m.shake(0.8); m.hud.say(NAMES[b.grade], LIGHT); m.place.struck(0.8, b.cx); m.bits.ring(b.face_at(), 9, Color(0.8, 0.4, 0.2), 0.6, 0.03)
	if b.st != was:
		if was == "stagger": m._learn("k_limp")
		if was in ["stuck", "clapped"]: m._learn("k_lies")
		if was in ["slam", "chomp"]: m._learn("k_mark")
		if was == "sweep": m._learn("k_over")
		if was == "clap": m._learn("k_drop")
		if was == "swing": m._learn("k_arc")
		if was == "stuck" and b.phase >= 2: m._learn("k_face")
		was = b.st
	if m.pl.a and m.pl.a.kind == "string" and m.pl.a != tw_a: m._learn("k_strings")
	tw_a = m.pl.a
	if m.pl.wv.q: whirl -= dt; if whirl < 0 and not m.pl.wv.reeling: whirl = TAU / lerpf(9.0, 16.0, m.pl.wv.power()) * 0.5; m.sfx.play("whirl", -11 + 5 * m.pl.wv.power(), 0.8 + 0.45 * m.pl.wv.power())      # once in every half round
	creak -= dt; if creak < 0 and b.on and b.open() and b.cur.hp < b.cur.HP * 0.6: creak = 0.5 + 0.6 * b.cur.hp / b.cur.HP; m.sfx.play("creak", -14, 1.0 - 0.3 * b.cur.hp / b.cur.HP)
	if b.st == "sweep" and dt > 0 and randf() < 0.5: m.bits.dust(Vector2(b.cur.p.x - b.side * 1.4, b.fy + 0.1), 1, 2.5, 1.4); if randf() < 0.4: m.bits.sparks(Vector2(b.cur.p.x, b.fy + 0.1), Vector2(-b.side, 0.5), 2, 8)
var tw_a = null; var whirl := 0.0; const CREAM := Color("FFF1D8")
func event(e: Dictionary) -> bool:
	var b = m.boss; var p: Vector2 = e.get("p", m.pl.p); var sfx = m.sfx; var bits = m.bits; var hud = m.hud; var marks = m.marks; var place = m.place
	match e.type:
		"roar": if m.mode == "play" and not m.prefs.lesson: m.prefs.lesson = true; m.prefs.write()
		"boss_hit":
			var heavy: bool = e.heavy; m.stop = maxf(m.stop, e.stop if e.blow else 0.03); m.beast.hurt(e.i, e.d, heavy); m.shake(0.30 if heavy else 0.16, e.d * (0.22 if heavy else 0.11)); sfx.play("heavy" if heavy else "hit", -4 if heavy else -6, 1.0 + 0.05 * m.pl.flow, 0.03); sfx.play("tail", -12, 1.3 + 0.4 * (1.0 - e.left))
			for q in (9 if heavy else 5): bits.put("spark", p, e.d.rotated(randf() * 2.0 - 1.0) * (3 + randf() * 8) + Vector2(0, 2), 0.5 + randf() * 0.4, 0.10, Color(0.85, 0.62, 0.34), 14, 1, 0.3)      # threads of hemp fly
			bits.flash(p, 2.2 if heavy else 1.4); if heavy: marks.light(p, Color(1.0, 0.78, 0.5), 2.6)
			place.struck(0.10 if heavy else 0.04, p.x); hud.took(p, m._free_side(p), e.dmg, CY if not e.blow else m.Yarn.tone(m.pl.flow) if m.pl.dull < 2 else Color("8D97A0")); m.chain = maxi(m.chain, m.pl.flow); if e.blow: hud.blow(e.why); m.used[e.why] = true; m._learn("break_" if e.why == "break" else e.why)
		"clank": hud.blow(m.pl.id); sfx.play("clang", -12, 0.8); bits.sparks(p, -e.d, 6, 9, Color(0.9, 0.86, 0.78)); m.beast.hurt(b.cur.i, e.d * 0.6, false); m.shake(0.10); hud.took(p, m._free_side(p), e.dmg, Color(0.6, 0.65, 0.7))
		"cut_rope":
			var last: bool = e.i == 2; m.stop = 0.18 if not last else 0.24; m.slow = 0.30; sfx.play("snap", 0, 0.6); sfx.play("unbound", -6, 0.8); m.shake(0.8, Vector2(0, 0.5)); bits.ring(p, 4.5, GOLD, 0.4, 0.12); bits.ring(p, 7.5, CY, 0.5, 0.06); bits.flash(p, 5, Color(1, 0.9, 0.7)); marks.light(p, Color(1.0, 0.85, 0.6), 7.0, 0.5); place.struck(0.8, p.x)
			for q in 26: bits.put("spark", p + Vector2(0, randf() * 2), Vector2.from_angle(randf() * TAU) * (3 + randf() * 12), 0.8 + randf() * 0.5, 0.12, Color(0.85, 0.62, 0.34), 16, 1, 0.3)
			hud.say(["ONE THREAD BROKEN", "TWO THREADS BROKEN", "THREADBREAK"][clampi(e.n - 1, 0, 2)], GOLD); m._grit(8)
		"phase": sfx.play("roar", -2, 0.9 - 0.08 * e.n); m.shake(0.7); place.act = m.act_of(e.n)
		"head": sfx.play("part", -2, 0.7); sfx.play("chain", -3, 0.6); sfx.play("roar", -4, 0.62); m.shake(0.7); hud.say("HE COMES HIMSELF", LIGHT); bits.sparks(p + Vector2(0, -3), Vector2.UP, 26, 15); place.struck(0.7, p.x); m._grit(6)
		"tell":
			match e.k:
				"slam", "chomp": sfx.play("creak", -7, 0.7); sfx.play("wind", -10, 0.6)
				"sweep": sfx.play("strain", -10, 0.8); sfx.play("growl", -8, 0.8)
				"clap": sfx.play("wind", -6, 0.8); sfx.play("creak", -9, 1.1)
				"spit": sfx.play("glint", -8, 0.8); sfx.play("fizz", -9, 1.3)
				"needle": sfx.play("glint", -6, 1.4); sfx.play("creak", -10, 1.5)
				"swing": sfx.play("chain", -5, 0.7); sfx.play("growl", -4, 0.7)
		"hand": m._learn("hand"); sfx.play("creak", -4, 0.6); sfx.play("wind", -5, 0.6); m.shake(0.2)
		"lock": sfx.play("ui", -5, 0.7)
		"swoop": sfx.play("dash", -4, 0.55); m.shake(0.12)
		"stomp":
			var big: bool = e.why == "chomp"; sfx.play("stomp", -1, 0.85 if big else 0.95); if big: sfx.play("clang", -6, 0.6)
			m.shake(0.85, Vector2(0, -0.5)); m.stop = maxf(m.stop, 0.05); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx * 2.6, 0.1), 12, 8, 1.7)
			marks.scar(Vector3(p.x, p.y, -0.2), Vector3.UP, Vector2(7.2, 4.0), 0.5); marks.debris(p, 9, 10, Color(0.24, 0.24, 0.24), 0.2, Vector2.ZERO, 0.32); marks.light(p + Vector2(0, 1), Color(1.0, 0.7, 0.4), 3.5, 0.24); place.struck(0.7, p.x); m._grit(6)
		"thump": sfx.play("thud", -5, 0.8); m.shake(0.35, Vector2(0, -0.2)); bits.dust(p, 14, 7, 1.6); place.struck(0.3, p.x)
		"clap": sfx.play("clang", -2, 0.7); sfx.play("heavy", -3, 0.7); m.shake(0.8); m.stop = maxf(m.stop, 0.05); bits.ring(p, 5.0, Color(1.0, 0.8, 0.6), 0.3, 0.10); for sy in [-1.0, 1.0]: bits.dust(p + Vector2(0, sy * 1.5), 9, 8, 1.5); bits.flash(p, 3.4); place.struck(0.5, p.x)
		"needle": for x in e.xs: sfx.play("trap", -6, 1.2); bits.sparks(Vector2(x, b.fy + 0.1), Vector2.UP, 8, 9); marks.scar(Vector3(x, b.fy, 0.3), Vector3.UP, Vector2(1.2, 0.8), 0.7)
		"string_gone": sfx.play("snap", -16, 1.5)
		"crash": sfx.play("crash", -2, 0.9); m.shake(0.8, Vector2(e.d * 0.5, 0)); m.stop = maxf(m.stop, 0.06); bits.dust(p, 16, 7, 2.0); bits.flash(p, 3.4); marks.debris(p, 10, 11, Color(0.20, 0.23, 0.26), 0.7, Vector2(-e.d * 0.8, 0), 0.36); place.struck(0.8, p.x); m._grit(6)
		"called": sfx.play("creak", -8, 1.3); sfx.play("chain", -9, 1.2)
		"pup_tell": sfx.play("glint", -9, 0.75) if e.k in ["sword", "acro"] else sfx.play("creak", -8, 1.4)
		"pup_lock": sfx.play("ui", -7, 0.75)
		"pup_go":
			if e.k == "acro": return true
			sfx.play("dash", -7, 0.8 if e.k == "drop" else 1.15); bits.dust(p - Vector2(0, 0.9), 5, 3.0, 0.6)
		"pup_land":
			if e.get("hard", false):
				sfx.play("thud", -5, 1.15); m.shake(0.30, Vector2(0, -0.2)); bits.dust(p, 12, 6, 1.1); marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(2.6, 1.6), 0.5); bits.sparks(p, Vector2.UP, 7, 9); if absf(p.x - m.pl.p.x) < 6 and m.pl.safe <= 0: m._learn("pup_red")
			else: sfx.play("land", -12, 0.9); bits.dust(p, 4, 2.5, 0.5)
		"snare":
			if e.q.ripe > 0.0: m._learn("limp"); m.used["limp"] = true; m.used["taken_"] = true
			m._learn("snare"); sfx.play("catch", -4, 1.15); sfx.play("reel", -9, 1.1); m.buzz(16); bits.ring(p, 1.4, CY, 0.16, 0.08); bits.sparks(p, Vector2.ZERO, 7, 8, Color(0.6, 0.95, 1.0)); whirl = 0.0
		"whirl_hit": m.used["flail"] = true; m.stop = maxf(m.stop, 0.045); m.shake(0.24, e.d * 0.2); sfx.play("thud", -9, 1.3); sfx.play("wood", -6, 0.9); bits.flash(p, 2.0); bits.sparks(p, e.d, 9, 13, Color(1.0, 0.86, 0.6))
		"hook": sfx.play("catch", -5, 1.0 + 0.12 * e.n); sfx.play("body", -6, 1.1); bits.ring(p, 1.3, CY, 0.16, 0.08); hud.pop(Vector3(m.pl.p.x, m.pl.p.y + 2.5, 1), "%d ON THE THREAD" % e.n, GOLD, 32); m.buzz(14)
		"loosed": if e.get("n", 1) > 1: sfx.play("sling", -5, 0.85); m.shake(0.35)
		"whirl_save": sfx.play("guard", -8, 1.2); bits.sparks(p, Vector2.UP, 6, 9)
		"clash":
			m._learn("clash"); sfx.play("clash", -1); m.stop = maxf(m.stop, 0.12); m.slow = 0.6; m.shake(0.6, e.d * 0.35); bits.flash(p, 4.0); bits.ring(p, 2.8, GOLD, 0.24, 0.11); marks.debris(p, 8, 11, Color(0.5, 0.12, 0.2), 0.3, Vector2.UP, 0.26); hud.pop(Vector3(p.x, p.y + 1.8, 1), "CRACK", GOLD, 46); place.struck(0.3, p.x)
		"drive_in":
			m._learn("driver"); sfx.big("giant", 0, 1.0, 0.3); m.stop = maxf(m.stop, 0.14); m.shake(0.85, Vector2(0, -0.7)); bits.ring(p + Vector2(0, 0.3), 3.6, GOLD, 0.28, 0.13); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx * 1.3, 0.1), 12, 9, 1.5)
			marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(5.4, 3.0), 0.6); marks.debris(p, 12, 13, Color(0.42, 0.12, 0.22), 0.2, Vector2.ZERO, 0.3); place.struck(0.6, p.x); hud.pop(Vector3(p.x, p.y + 2.2, 1), "PILE DRIVER", GOLD, 46)
		"strong_in": sfx.play("curtain", -1); sfx.soon("curtain", 0.35, -5, 0.85); m.shake(0.3); hud.say(m.w.strong.NAME[e.k], GOLD)
		"strong_land": sfx.play("giant", -2, 1.0 if e.k == "jaw" else 1.5); m.shake(0.8 if e.k == "jaw" else 0.4, Vector2(0, -0.6)); bits.dust(p, 18, 9, 1.7); place.struck(0.6, p.x); sfx.soon("clack" if e.k == "jaw" else "heels", 0.35, -2)
		"strong_call": sfx.play("clack" if m.w.strong.q.kind == "jaw" else "heels", -4, 0.9); hud.pop(Vector3(p.x, p.y + 2.8, 1), "HELP IS COMING", GOLD, 28)
		"strong_tell": sfx.play("clack" if m.w.strong.q.kind == "jaw" else "heels", -4, {"smash": 0.8, "swat": 1.0, "ram": 0.7, "snap": 1.3}.get(e.k, 1.0)); if e.k in ["smash", "ram"]: sfx.play("creak", -9, 0.7)
		"strong_lock": sfx.play("ui", -6, 0.7)
		"strong_go": m._learn("s_" + e.k); sfx.play("swing_big", -3, {"smash": 0.8, "swat": 1.0, "ram": 0.7}.get(e.k, 1.3)); bits.dust(p - Vector2(0, 0.9), 6, 5, 0.9)
		"strong_smash": sfx.play("giant", -1, 0.92); m.stop = maxf(m.stop, 0.05); m.shake(0.75, Vector2(0, -0.6)); bits.dust(p, 16, 9, 1.5); marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(3.8, 2.2), 0.6); marks.debris(p, 8, 11, Color(0.30, 0.14, 0.34), 0.2, Vector2.ZERO, 0.26); place.struck(0.5, p.x)
		"strong_stab": sfx.play("dart", -2, 0.8); sfx.play("thud", -7, 1.4); m.shake(0.35, Vector2(0, -0.35)); bits.sparks(p, Vector2.UP, 10, 12); bits.ring(p + Vector2(0, 0.2), 1.6, CREAM, 0.16, 0.08); marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(1.6, 1.2), 0.5)
		"pin_go": sfx.play("dart", -6, 1.1, 0.05)
		"pin_stuck": sfx.play("dart", -11, 1.6)
		"strong_dizzy": sfx.play("cloth", -8, 0.8); hud.pop(Vector3(p.x, p.y + 2.0, 1), "DIZZY", GOLD, 34)
		"strong_wall": sfx.play("giant", -4, 1.2); sfx.play("curtain", -8, 1.3); m.shake(0.6, Vector2(e.d * 0.5, 0)); bits.dust(p, 14, 7, 1.4); if e.last: hud.pop(Vector3(p.x - e.d, p.y + 2.2, 1), "DAZED", GOLD, 34)
		"strong_hit":
			if m.strong: m.strong.hit(e)
			m.stop = maxf(m.stop, e.stop); var hv: bool = e.heavy; m.shake(0.32 if hv else 0.13, e.d * (0.24 if hv else 0.10)); bits.sparks(p, e.d, 14 if hv else 6, 15 if hv else 9, Color(1.0, 0.86, 0.6)); if hv: bits.flash(p, 3.2)
			if e.get("dull", false): sfx.play("guard", -7, 0.8 + 0.004 * e.bal)
			else: sfx.play("heavy" if hv else "hit", -3 if hv else -6, 1.0, 0.04); if hv: sfx.play("body", -5, 0.8)
		"strong_flip": sfx.play("swing_big", -6, 1.5); sfx.play("cloth", -5, 1.2)
		"strong_open": m._learn("s_open"); sfx.quiet(0.12); sfx.soon("kneel", 0.10, 0); m.stop = maxf(m.stop, 0.12); m.slow = 0.45; m.shake(0.4); bits.ring(p, 3.0, GOLD, 0.4, 0.12)      # no headline: the sign at him and the board say what to do now, and nothing may lie over them
		"strong_up": sfx.play("clack" if m.w.strong.q.kind == "jaw" else "heels", -4, 0.8)
		"knot_off": sfx.big("knot_off", 1, 1.0, 0.5); m.stop = maxf(m.stop, 0.15); m.slow = 0.4; m.shake(0.9, Vector2(0, -0.5)); bits.flash(p, 5.0); bits.ring(p, 4.6, GOLD, 0.4, 0.14); bits.sparks(p, Vector2.UP, 26, 16); marks.debris(p, 12, 13, Color(0.5, 0.12, 0.2), 0.3, Vector2.UP, 0.3); place.struck(0.6, p.x); hud.say("%s" % {2: "ONE STRING GONE", 1: "ONE LEFT"}.get(e.n, ""), GOLD); m.buzz(40)
		"strong_down":
			if m.strong: m.strong.down(e)
			sfx.soon("curtain", 0.7, -3, 1.15); m.slow = 0.3; hud.say(m.w.strong.NAME[e.k] + " IS DOWN", GOLD); sfx.soon("cheer", 0.35, -6)
		"hurl": m._learn("hurl"); m.living.leave(m.weaver.hand, Vector3(p.x, p.y, 0.4)); sfx.play("dash", -4, 0.75 + 0.2 * e.power); sfx.play("sling", -12 + 6 * e.power, 1.2); m.shake(0.14 + 0.16 * e.power, e.d * 0.25); bits.ring(p, 1.2 + e.power, GOLD if e.power >= 1 else CY, 0.2, 0.08); bits.sparks(p, -e.d, int(6 + 8 * e.power), 13)
		"slam":
			m._learn("slam"); sfx.play("stomp", -4, 1.1); sfx.play("thud", -4, 0.8); m.shake(0.55, Vector2(0, -0.45)); bits.ring(p + Vector2(0, 0.2), 2.7, CREAM, 0.22, 0.10); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx, 0.1), 8, 7, 1.2)
			marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(4.0, 2.2), 0.55); marks.debris(p, 7, 10, Color(0.24, 0.24, 0.24), 0.2, Vector2.ZERO, 0.26); place.struck(0.3, p.x)
		"reel_in": m._learn("reel_in"); sfx.play("reel", -4, 0.85); m._ghost()
		"tossed": m._learn("tossed"); sfx.play("spring", -7, 1.15); bits.dust(p - Vector2(0, 1.0), 6, 4, 0.8)
		"taken": m._learn("taken"); m.used["mate"] = true; sfx.play("unbound", -5, 1.25); sfx.play("tie", -4, 0.8); m.slow = 0.5; m.stop = maxf(m.stop, 0.07); bits.ring(p, 2.6, CY, 0.4, 0.10); bits.sparks(p, Vector2.UP, 18, 11, Color(0.6, 0.95, 1.0)); hud.say("HIS STRING IS YOURS", CY)
		"mate_swing": sfx.play("swing", -15, 1.35)
		"mate_gone": sfx.play("snap", -7, 1.3); if e.why == "saved": sfx.play("guard", -5, 0.9); m.stop = maxf(m.stop, 0.08); hud.pop(Vector3(p.x, p.y + 2.0, 1), "IT TOOK THE BLOW", CY, 34)
		"stitch": sfx.play("stitch", -5, 1.0 + 0.06 * mini(e.n, 4)); m.stop = maxf(m.stop, 0.02); bits.sparks(p, m.pl.v.normalized(), 6, 9, Color(0.6, 0.95, 1.0)); bits.ring(p, 0.8, CY, 0.14, 0.07); if e.n >= 2: hud.pop(Vector3(p.x, p.y + 1.6, 1), "x%d" % e.n, CY, 26 + 3 * e.n)
		"draw":
			m._learn("draw"); sfx.play("drawn", -1); m.stop = maxf(m.stop, 0.09); m.slow = 0.6; m.shake(0.4, Vector2(-m.pl.face * 0.3, 0)); var last: Vector3 = m.weaver.hand
			for q in e.at: var o := Vector3(q.x, q.y, 0.85); m.living.leave(last, o); last = o; bits.flash(q, 1.8); bits.sparks(q, (p - q).normalized(), 8, 14)
		"reel_back": sfx.play("reel", -11, 1.25)
		"meteor":
			sfx.play("stomp", -1, 0.9); sfx.play("crash", -9, 1.2); m.shake(0.7, Vector2(0, -0.6)); bits.ring(p + Vector2(0, 0.3), 3.3, GOLD, 0.26, 0.12); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx * 1.4, 0.1), 12, 9, 1.5)
			marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(5.4, 3.0), 0.6); marks.debris(p, 10, 13, Color(0.24, 0.24, 0.24), 0.2, Vector2.ZERO, 0.3); marks.light(p + Vector2(0, 1), Color(1.0, 0.8, 0.5), 4.0, 0.24); place.struck(0.5, p.x)
		"splat": sfx.play("splinter", -5, 1.1); sfx.play("thud", -5, 1.0); m.stop = maxf(m.stop, 0.05); m.shake(0.35, e.v.normalized() * 0.3); bits.flash(p, 2.4); bits.dust(p, 9, 6, 1.0); if e.last: hud.pop(Vector3(p.x, p.y + 1.8, 1), "SPLAT", GOLD, 36)
		"floored": sfx.play("thud" if e.hard else "land", -6 if e.hard else -9, 1.1); bits.dust(p, 9 if e.hard else 5, 5, 0.9); if e.hard: m.shake(0.25, Vector2(0, -0.25)); m.stop = maxf(m.stop, 0.035); bits.ring(p + Vector2(0, 0.2), 1.6, CREAM, 0.16, 0.08)
		"ring_out": m._learn("ring_out"); sfx.play("sling", -8, 0.8); hud.pop(Vector3(p.x, p.y + 2.0, 1), "OVER THE EDGE", GOLD, 36)
		"chase": sfx.play("jump", -3, 1.12); sfx.play("cloth", -8, 1.2); bits.ring(p - Vector2(0, 0.6), 1.5, CY, 0.18, 0.07); bits.dust(p - Vector2(0, 0.7), 8, 4, 0.9); m._learn("chase"); m.used["chase"] = true
		"recall": sfx.play("catch", -5, 1.2); sfx.play("reel", -8, 1.25); bits.sparks(p, Vector2.ZERO, 7, 8, Color(0.6, 0.95, 1.0)); m._learn("recall"); m.used["recall"] = true
		"dived": if not e.hit: sfx.play("thud", -8, 0.9); bits.dust(p, 12, 6, 1.1); m.shake(0.18, Vector2(0, -0.2))
		"pup_hit" when e.why in LANE:      # each has a weight of its own; the pause is his and the hero's alone (sim/air.gd), the world goes on
			var L: Array = LANE[e.why]; m.pups.hit(e); m.shake(L[0], e.d * L[0] * 0.9); sfx.play(L[1], L[2], L[3], 0.03); sfx.play(L[4], L[2] - 3, L[5], 0.03); bits.sparks(p, e.d, int(L[6]), 14, Color(1.0, 0.86, 0.6)); bits.flash(p, 1.4 + L[0] * 2.4); hud.took(p, m._free_side(p), e.dmg, GOLD if L[0] > 0.3 else m.Yarn.tone(m.pl.flow)); hud.blow(e.why); m._learn(e.why); m.used[e.why] = true; m.buzz(12 + int(L[0] * 50))
			if L[0] > 0.3: bits.ring(p, 2.0, CREAM, 0.18, 0.09); marks.light(p, Color(1.0, 0.8, 0.55), 2.8)
		"pup_hit" when e.why == "flykick": m.pups.hit(e); m.stop = maxf(m.stop, e.stop); m.shake(0.34, e.d * 0.30); sfx.play("foot_wood", -1, 1.0, 0.05); bits.sparks(p, e.d, 9, 13, Color(1.0, 0.86, 0.6)); bits.dust(p, 6, 4, 0.9); bits.flash(p, 2.0); hud.took(p, m._free_side(p), e.dmg, GOLD); m._learn("flykick"); m.used["flykick"] = true; m.buzz(26)
		"once_more": sfx.play("bell_ship", -3); sfx.play("wood", -9, 1.2); hud.pop(Vector3(p.x, p.y + 2.4, 1), "ONCE MORE", GOLD, 40); m.guide.sign = {}
		"pup_hit": m.pups.hit(e); m.stop = maxf(m.stop, maxf(e.stop, 0.075 if e.last else 0.035)); m.shake(0.30 if e.last else 0.15, e.d * (0.22 if e.last else 0.12)); sfx.play("heavy" if e.last else "hit", -4 if e.last else -6, 1.05 + 0.05 * m.pl.flow, 0.04); sfx.play("wood", -7 if e.last else -10, 1.0 - 0.12 * float(e.last)); bits.sparks(p, e.d, 13 if e.last else 7, 14, Color(1.0, 0.86, 0.6)); bits.flash(p, 2.6 if e.last else 1.5); hud.took(p, m._free_side(p), e.dmg, m.Yarn.tone(m.pl.flow)); m.chain = maxi(m.chain, m.pl.flow); hud.blow(e.why); m.used[e.why] = true; m._learn(e.why); if e.last: marks.light(p, Color(1.0, 0.8, 0.55), 2.8)
		"pup_down":
			if e.why == "string": sfx.play("snap", -3, 1.1); m.stop = maxf(m.stop, 0.06); bits.ring(p + Vector2(0, 1.6), 1.7, CY, 0.25, 0.09); hud.pop(Vector3(p.x, p.y + 2.6, 1), "STRING CUT", CY, 34); m._learn("pup_string")
			elif e.why == "king": hud.pop(Vector3(p.x, p.y + 2.2, 1), "HIS OWN HAND", GOLD, 32)
			if e.row >= 2: hud.pop(Vector3(p.x, p.y + 2.9, 1), "x%d" % e.row, GOLD, 44)
			if e.why in ["blow", "string"]: m._learn("pup")
		"bowl":
			sfx.play("thud", -2, 0.9); sfx.play("clang", -7, 0.9); m.stop = maxf(m.stop, 0.05 if e.has("small") else 0.11); m.shake(0.35 if e.has("small") else 0.6, e.d * 0.35); bits.flash(p, 3.2 if e.has("small") else 4.6, Color(1, 0.85, 0.6)); bits.ring(p, 2.4 if e.has("small") else 4.2, GOLD, 0.3, 0.08); bits.sparks(p, -e.d, 16, 16)
			if not e.has("small"): m._learn("bowl"); hud.say("BOWLED INTO HIM", GOLD); place.struck(0.4, p.x); marks.light(p, Color(1.0, 0.8, 0.5), 4.5); m.pups.shatter({"p": p, "v": e.d * -9.0, "floor": b.fy}, e.get("k", "sword") == "sword")
		# 14.0: what hangs on the rope
		"pup_ripe": sfx.play("limp", -1); bits.ring(p, 2.0, CY, 0.30, 0.09); hud.pop(Vector3(p.x, p.y + 2.3, 1), "HE HANGS LIMP", CY, 28)
		"pup_back": sfx.play("jerked", 0); bits.ring(p, 1.8, HOT, 0.30, 0.10); hud.pop(Vector3(p.x, p.y + 2.3, 1), "PULLED UP AGAIN", HOT, 28)
		"ball": m._learn("ball"); m.used["ball"] = true; sfx.play("ball", 0); m.stop = maxf(m.stop, 0.07); m.shake(0.30, m.pl.v.normalized() * 0.3); bits.ring(p, 1.8, GOLD, 0.22, 0.10); bits.sparks(p, m.pl.v.normalized(), 10, 13, Color(0.6, 0.95, 1.0)); m.buzz(20)
		"ball_hit": sfx.play("ball_hit", 0); m.stop = maxf(m.stop, 0.06); m.shake(0.42, e.d * 0.35); bits.flash(p, 2.8); bits.ring(p, 2.4, GOLD, 0.22, 0.10); bits.sparks(p, e.d, 14, 15, Color(1.0, 0.86, 0.6)); marks.debris(p, 5, 11, Color(0.5, 0.12, 0.2), 0.3, e.d, 0.24)
		"bungee":
			m._learn("bungee"); m.used["bungee"] = true; sfx.big("bungee", 0, 1.0, 0.25); m.stop = maxf(m.stop, 0.10); m.shake(0.62, Vector2(0, -0.7)); bits.ring(p + Vector2(0, 0.3), 3.4, GOLD, 0.26, 0.13); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx * 1.3, 0.1), 12, 9, 1.4)
			marks.scar(Vector3(p.x, p.y, 0.1), Vector3.UP, Vector2(4.8, 2.6), 0.6); marks.debris(p, 9, 12, Color(0.30, 0.14, 0.34), 0.2, Vector2.ZERO, 0.28); place.struck(0.5, p.x); m.buzz(30)
		"hooked": m._learn("hook"); m.used["hook"] = true; sfx.play("hooked", 0, 0.94 + 0.06 * e.n); bits.flash(p, 2.4); bits.ring(p, 2.0, GOLD, 0.20, 0.10); m.shake(0.30, e.d * 0.3); m._ghost(); if e.n > 1: hud.pop(Vector3(p.x, p.y + 1.9, 1), "%d IN ONE FLIGHT" % e.n, GOLD, 30 + 2 * e.n)
		"strung": m._learn("strung"); m.used["strung"] = true; sfx.play("strung", 0); m.shake(0.25, Vector2(0, 0.3)); bits.ring(p, 1.6, CY, 0.3, 0.09); hud.pop(Vector3(p.x, p.y + 1.6, 1), "STRUNG UP", CY, 34)
		"torn": m._learn("torn"); m.used["torn"] = true; sfx.play("torn", 0); m.stop = maxf(m.stop, 0.08); m.shake(0.35, e.d * -0.3); bits.sparks(p, -e.d, 12, 13); bits.ring(p, 2.0, GOLD, 0.24, 0.10); hud.pop(Vector3(p.x, p.y + 2.3, 1), "HIS SHIELD IS YOURS", GOLD, 30)
		"disc_wall": sfx.play("clang", -5, 1.2); m.shake(0.25, e.d * 0.2); bits.sparks(p, e.d, 14, 14)
		"club_go": sfx.play("club", 0)
		"club_stuck": sfx.play("wood", -9, 1.2); bits.sparks(p, Vector2.UP, 5, 8)
		"frayed": sfx.play("strand", 0); m.stop = maxf(m.stop, 0.08); m.shake(0.4); bits.ring(p, 3.0, GOLD, 0.35, 0.10); hud.say("ONE LAST STRAND", GOLD)
		"pup_break":
			if e.get("k", "") == "disc": sfx.play("splinter", -4, 1.1); bits.sparks(p, Vector2.UP, 12, 12); return true
			sfx.play("smash", -11, 1.25); sfx.play("splinter", -5); bits.dust(p, 6, 4, 0.8); marks.debris(p, 5, 9, Color(0.30, 0.10, 0.08), 0.4, e.v.normalized(), 0.22); m.pups.shatter({"p": p, "v": e.v, "floor": m.w.floor_under(p.x, p.y)}, e.get("k", "sword") == "sword")
		"cleared": if e.heart: sfx.play("knot", -3, 1.0); bits.ring(m.pl.p, 2.2, Color("FF7A6E"), 0.4, 0.07); hud.pop(Vector3(m.pl.p.x, m.pl.p.y + 2.2, 1), "A KNOT BACK", Color("FF9A8C"), 34)
		"reel": sfx.play("growl", -5, 1.2); bits.sparks(p, Vector2(0, 0.8), 14, 12)
		"fall": sfx.play("chain", -2, 0.6); sfx.play("crash", -4, 0.8); m.stop = 0.10; m.slow = 0.5; m.shake(0.7); hud.say("HE HANGS LIMP", GOLD); m._grit(5)
		"up": sfx.play("chain", -8, 0.9); sfx.play("creak", -12, 0.8)
		"toss": m.used["lift_"] = true; sfx.play("spring", -4, 0.9); bits.ring(p - Vector2(0, 0.7), 1.8, CY, 0.24, 0.08); m.fling_t = 0.5; bits.dust(p - Vector2(0, 0.7), 6, 5, 0.9)
		"spit": sfx.play("spit", -3, 0.8); bits.flash(p, 3.4, Color(1, 0.5, 0.2)); marks.light(p, Color(1.0, 0.45, 0.2), 3.0); m.shake(0.2)
		"boss_die":
			sfx.play("boom", 0); sfx.play("roar", -5, 0.5); m.shake(1.0); place.struck(1.0, p.x); place.act = 3; marks.light(p, Color(1.0, 0.75, 0.45), 9.0, 0.6); m._grit(10); bits.sparks(p, Vector2.ZERO, 40, 22); bits.ring(p, 13, Color(0.9, 0.62, 0.32), 0.8, 0.03); if m.mode == "title": return true
			m.won()
		_: return false
	return true
## where the eye wants to be in this fight: [x, y, z, how near the numbers of the guide may pull it]
func eye(p: Vector2, hw_of: Callable) -> Vector3:
	var b = m.boss; var ar: Rect2 = m.w.ARENA; var l = b.cur; var gap := absf(p.x - l.p.x); var on_it: bool = m.pl.ground and m.pl.ground_s and b.limbs.any(func(q): return q.top == m.pl.ground_s); var z := clampf(26.0 + gap * 0.30, 29.0, 33.0); if on_it or b.open() and gap < 6: z = 27.0      # 3.1: he said it is far too near. It was 20.5 to 26.5, 19 on the hand
	if b.st in ["roar", "phase", "head"]: z = 36.0
	if b.phase >= 2 and b.st in ["tell_swing", "swing"]: z = 34.0
	var above: bool = b.st in ["tell_slam", "tell_chomp"] or b.phase == 1 and not on_it; if above: z = maxf(z, 30.0)      # the hand that will fall, the mouth that will spit
	if b.st == "tell_sweep" and not on_it: z = 34.0      # where it comes from has to be in the picture before it comes
	var spit: bool = b.phase < 2 and (b.st in ["tell_spit", "spit"] or b.bolts.any(func(q): return not q.mine and q.t < 0.5)); if spit: z = maxf(z, 34.0)      # so has his mouth
	var hw: float = hw_of.call(z); var x := lerpf(p.x, l.p.x, 0.40) if b.hp > 0 else p.x; if b.st == "roar": x = lerpf(p.x, b.cx, 0.7)
	if b.st == "tell_sweep": x = lerpf(p.x, b.run.x, 0.45)
	if spit: x = lerpf(p.x, b.face_at().x, 0.4)
	x = clampf(x, ar.position.x + hw - 3, ar.end.x - hw + 3) if hw * 2 < ar.size.x + 6 else ar.get_center().x
	return Vector3(x, ar.position.y + 8.0 + (p.y - ar.position.y) * 0.30 + (1.6 if b.st == "roar" else 1.8 if spit else 0.7 if above else 0.0), z)
