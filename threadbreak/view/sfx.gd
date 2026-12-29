extends Node
# Sounds. No music. `play` takes a name and picks one of its variants; loops follow a number (speed, tension). Built by tools/make_impact.py (10.0).
#   THE GREAT ONES (10.0): `quiet` empties the ear for a moment, `big` comes into that silence and pushes everything else down while it rings, `soon` = a moment later, in real time (a tower falls after the blow, not with it)
var bank := {}; var pool := []; var at := 0; var loops := {}; var last := {}; var muted := false; var vol := 1.0; var far := 0.0; var air := 1.0; var base := 0.0; var when := {}; var who := {}      # how loud the things that happen are, and the place
var duck := 0.0; var still := 0.0; var line := []; var own := {}; var born := {}; var real := false; var calm := 0.0      # calm: dB under full, as long as a place is quiet
## The whole mix (measured with tools/loud.sh): nothing over -1 dBTP, about -18 LUFS while something happens. The web page plays samples without effects, so the trim has to do most of it.
const TRIM := -6.5; const VOICES := 26; const LOOPS := ["gale", "hum", "place", "storm"]
func _ready() -> void:
	AudioServer.set_bus_volume_db(0, TRIM); var lim := AudioEffectHardLimiter.new(); lim.ceiling_db = -1.5; AudioServer.add_bus_effect(0, lim)
	for f in ResourceLoader.list_directory("res://audio"):
		if not f.ends_with(".ogg"): continue
		var k: String = f.get_basename(); if k in LOOPS or k.trim_prefix("r_") in LOOPS: continue
		if k[-2] == "_" and k[-1].is_valid_int(): k = k.left(-2)
		if not bank.has(k): bank[k] = []
		bank[k].append(load("res://audio/" + f))
	for i in VOICES: var p := AudioStreamPlayer.new(); add_child(p); pool.append(p)
	for n in LOOPS: var s: AudioStreamOggVorbis = load("res://audio/%s.ogg" % n); s.loop = true; var p := AudioStreamPlayer.new(); p.stream = s; p.volume_db = -60; add_child(p); loops[n] = p
## the real world: recordings of cloth, rope, boots and blows instead of plucked strings and wood (tools/make_real.py: r_X is played for X), and three other beds
func real_(on: bool) -> void:
	if on == real: return
	real = on; calm = 0.0
	for n in LOOPS: if ResourceLoader.exists("res://audio/r_%s.ogg" % n): var s: AudioStreamOggVorbis = load("res://audio/%s%s.ogg" % ["r_" if on else "", n]); s.loop = true; var was: bool = loops[n].playing; loops[n].stream = s; if was: loops[n].play()
func start() -> void: for n in loops: if not loops[n].playing: loops[n].play()
const SOFT := {"blast": -4.5, "boom": -3.0, "pop": -4.0, "cannon": -4.0, "shot": -3.5, "tear": -3.5, "strike": -3.0, "strike_go": -2.0, "far_gun": -3.0}      # the fleet is louder than anything before it: measured with tools/loud.sh
const DUCK := -11.0      # dB, what everything else goes down by under a great one
func play(k: String, db := 0.0, pitch := 1.0, wob := 0.06) -> void:
	if real and bank.has("r_" + k): k = "r_" + k
	if muted or vol <= 0.01 or not bank.has(k): return
	var l: Array = bank[k]; var i := randi() % l.size(); if l.size() > 1 and i == last.get(k, -1): i = (i + 1) % l.size()
	last[k] = i; var now := Time.get_ticks_msec(); if now - int(when.get(k, -999)) < 38: return      # the same thing twice in one moment is only louder
	when[k] = now; var p: AudioStreamPlayer = pool[at]; var mine: Array = who.get_or_add(k, []); at = (at + 1) % pool.size()
	while mine.size() >= 3: var old: AudioStreamPlayer = mine.pop_front(); if old.playing and old.stream in l and old != p: old.stop()      # at most three of a kind: a row of blasts does not eat everything else
	mine.append(p); p.stream = l[i]; own[p] = db + far + base + calm + linear_to_db(vol) + SOFT.get(k, 0.0); born[p] = now; p.volume_db = own[p]; p.pitch_scale = pitch * (1 + (randf() - 0.5) * 2 * wob); p.play()
## one of the great ones: it takes the ear for itself
func big(k: String, db := 0.0, pitch := 1.0, hold := 0.45) -> void: still = 0.0; duck = maxf(duck, hold); play(k, db, pitch, 0.02); for p in pool: if p.playing and born.get(p, 0) < Time.get_ticks_msec() - 60: p.volume_db = own[p] + DUCK
## nothing for t seconds, except what begins in it
func quiet(t: float) -> void: still = maxf(still, t)
func soon(k: String, after: float, db := 0.0, pitch := 1.0) -> void: if line.size() < 24: line.append([after, k, db, pitch])
func fresh() -> void: line.clear(); still = 0.0; duck = 0.0
## real time, also while the picture stands still
func tick(real: float) -> void:
	still = maxf(0.0, still - real); duck = maxf(0.0, duck - real); var now := Time.get_ticks_msec()
	if still > 0.0: for p in pool: if p.playing and now - int(born.get(p, 0)) > 90: p.volume_db = move_toward(p.volume_db, own[p] - 34.0, real * 260.0)
	for i in range(line.size() - 1, -1, -1): line[i][0] -= real; if line[i][0] <= 0.0: var q: Array = line[i]; line.remove_at(i); play(q[1], q[2], q[3])
func level(k: String, v: float, dt: float, pitch := 1.0) -> void: var p: AudioStreamPlayer = loops[k]; var low := 0.03 if still > 0.0 else 0.30 if duck > 0.0 else 1.0; var to := linear_to_db(maxf(0.0008, v * air * low if not muted else 0.0)); p.volume_db = lerpf(p.volume_db, to, 1 - exp(-(9.0 if to > p.volume_db else 26.0) * dt)); p.pitch_scale = pitch
## the page or the app is no longer in front: silence
func hush(on: bool) -> void: AudioServer.set_bus_mute(0, on)
