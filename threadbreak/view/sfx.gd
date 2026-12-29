extends Node
# Sounds. No music. `play` takes a name and picks one of its variants; loops follow a number (speed, tension).
var bank := {}; var pool := []; var at := 0; var loops := {}; var last := {}; var muted := false; var vol := 1.0; var far := 0.0; var air := 1.0; var base := 0.0; var when := {}; var who := {}      # how loud the things that happen are, and the place
const NAMES := ["cut_1", "cut_2", "cut_3", "cut_tell", "steel_1", "steel_2", "steel_3", "snip", "rip", "world", "weave", "hush", "blast_1", "blast_2", "blast_3", "pop_1", "pop_2", "cannon_1", "cannon_2", "shot", "fuse", "whistle", "tear", "far_gun_1", "far_gun_2", "strike_go", "strike_1", "strike_2", "strike_3", "wood_1", "wood_2", "wood_3", "splinter_1", "splinter_2", "whirl_1", "whirl_2", "kick_1", "kick_2", "reel", "stitch", "drawn", "boom", "break", "gear", "knot", "loose", "over", "part", "steam", "unbound", "chain", "clang_1", "clang_2", "creak_1", "creak_2", "snap", "spring", "steal", "strain", "thud", "tie", "catch_1", "catch_2", "catch_3", "charge", "crash", "dash_1", "dash_2", "die", "fizz", "glint", "go", "gold", "growl", "guard", "heavy_1", "heavy_2", "heavy_3", "hit_1", "hit_2", "hit_3", "hit_4", "horns", "hurt_1", "hurt_2", "jump_1", "jump_2", "land_1", "land_2", "let_go_1", "let_go_2", "parry", "rev", "roar", "shake", "sling", "slip", "smash", "spit", "step_1", "step_2", "step_3", "step_4", "stomp", "swing_1", "swing_2", "swing_3", "swing_4", "tail", "trap", "ui", "wind", "wound", "zip"]
## The whole mix (measured with tools/loud.sh): nothing over -1 dBTP, about -18 LUFS while something happens. The web page plays samples without effects, so the trim has to do most of it.
const TRIM := -3.5
func _ready() -> void:
	AudioServer.set_bus_volume_db(0, TRIM); var lim := AudioEffectHardLimiter.new(); lim.ceiling_db = -1.5; AudioServer.add_bus_effect(0, lim)
	for n in NAMES:
		var k: String = n; if k[-2] == "_" and k[-1].is_valid_int(): k = k.left(-2)
		if not bank.has(k): bank[k] = []
		bank[k].append(load("res://audio/%s.ogg" % n))
	for i in 18: var p := AudioStreamPlayer.new(); add_child(p); pool.append(p)
	for n in ["gale", "hum", "place"]: var s: AudioStreamOggVorbis = load("res://audio/%s.ogg" % n); s.loop = true; var p := AudioStreamPlayer.new(); p.stream = s; p.volume_db = -60; add_child(p); loops[n] = p
func start() -> void: for n in loops: if not loops[n].playing: loops[n].play()
const SOFT := {"blast": -4.5, "boom": -3.0, "pop": -4.0, "cannon": -4.0, "shot": -3.5, "tear": -3.5, "strike": -3.0, "strike_go": -2.0, "far_gun": -3.0}      # the fleet is louder than anything before it: measured with tools/loud.sh
func play(k: String, db := 0.0, pitch := 1.0, wob := 0.06) -> void:
	if muted or vol <= 0.01 or not bank.has(k): return
	var l: Array = bank[k]; var i := randi() % l.size(); if l.size() > 1 and i == last.get(k, -1): i = (i + 1) % l.size()
	last[k] = i; var now := Time.get_ticks_msec(); if now - int(when.get(k, -999)) < 38: return      # the same thing twice in one moment is only louder
	when[k] = now; var p: AudioStreamPlayer = pool[at]; var mine: Array = who.get_or_add(k, []); at = (at + 1) % pool.size()
	while mine.size() >= 3: var old: AudioStreamPlayer = mine.pop_front(); if old.playing and old.stream in l and old != p: old.stop()      # at most three of a kind: a row of blasts does not eat everything else
	mine.append(p); p.stream = l[i]; p.volume_db = db + far + base + linear_to_db(vol) + SOFT.get(k, 0.0); p.pitch_scale = pitch * (1 + (randf() - 0.5) * 2 * wob); p.play()
func level(k: String, v: float, dt: float, pitch := 1.0) -> void: var p: AudioStreamPlayer = loops[k]; var to := linear_to_db(maxf(0.0008, v * air if not muted else 0.0)); p.volume_db = lerpf(p.volume_db, to, 1 - exp(-9 * dt)); p.pitch_scale = pitch
## the page or the app is no longer in front: silence
func hush(on: bool) -> void: AudioServer.set_bus_mute(0, on)
