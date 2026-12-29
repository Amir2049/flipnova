extends RefCounted
# What the player chose and what he knows already. Kept apart from nothing: there is no progress to lose, only wins and a best time.
const FILE := "user://threadbreak.cfg"
const STICK := [0.10, 0.20, 0.35]; const STICKS := ["QUICK", "NORMAL", "WORN OUT"]      # how far the stick moves before it counts
const KEYS := {"jump": KEY_SPACE, "thread": KEY_K, "dash": KEY_L, "hit": KEY_J}
const ALSO := {"thread": [KEY_X], "dash": [KEY_C, KEY_SHIFT], "hit": [KEY_Z], "jump": []}
var far := 0; var buzz := true; var sound := 8; var air := 6; var shake := 8; var flash := true; var full := false; var level := "normal"; var lesson := false; var known := {}; var keys := KEYS.duplicate(); var wins := {}; var best := 0.0; var best_b := 0.0; var look := 0; var tap := false; var stick := 1; var broken := false; var off := false
## THE PUPPET KING: how many of the three he has cut down, which one he meets next, best times and knots for each
var holds := true; var zooms := true; var streaks := true; var drag := false; var spots := {}      # 3.3: short stops on a hit, zooms and slow motion, streaks and silhouettes, aiming by dragging, where his buttons are
var ease := -1      # 0 CALM, 1 FAIR, 2 FIERCE; -1: nobody has asked him yet
var map := 2      # which way this file knows
var cords := 0      # which of his ropes on the way are cut (bits, sim/stays.gd): GO ON and TO THE KING find them so
var far_duel := 0; var far_way := 0; var duel := 0; var duel_chain := 0; var far_sky := 0; var sky := 0; var sky_lit := 0      # THE STOLEN SKY: how far, 2 = she is free, most stars lit
var far_fleet := 0; var fleet := 0; var fleet_chain := 0      # BURN HIS FLEET: how far, 2 = it is burnt, the longest chain
var crowns := 0; var grade := 0; var times := {}; var knots := {}
func read() -> void:
	var c := ConfigFile.new(); if c.load(FILE) != OK: return
	sound = clampi(_n(c, "sound", 8), 0, 10); air = clampi(_n(c, "air", 6), 0, 10); shake = clampi(_n(c, "shake", 8), 0, 10); flash = bool(c.get_value("s", "flash", true)); buzz = bool(c.get_value("s", "buzz", true)); full = bool(c.get_value("s", "full", false)); var l = c.get_value("s", "level", "normal"); level = l if l in ["easy", "normal", "hard"] else "normal"; lesson = bool(c.get_value("s", "lesson", false)); best = maxf(0, float(c.get_value("s", "best", 0.0)))
	tap = bool(c.get_value("s", "tap", false)); stick = clampi(_n(c, "stick", 1), 0, 2); look = clampi(_n(c, "look", 0), 0, 4); far = clampi(_n(c, "far", 0), 0, 21); if _n(c, "map", 1) < 2 and far >= 14: far += 6      # 3.3: six places more before the king
	far = mini(far, 21); for q in ["best", "best_b"]: var v = c.get_value("s", q, 0.0); if v is float or v is int: set(q, maxf(0.0, float(v)))
	far_way = clampi(_n(c, "far_way", 0), 0, 6); far_duel = clampi(_n(c, "far_duel", 0), 0, 4); duel = clampi(_n(c, "duel", 0), 0, 2); duel_chain = clampi(_n(c, "duel_chain", 0), 0, 999); far_sky = clampi(_n(c, "far_sky", 0), 0, 7); sky = clampi(_n(c, "sky", 0), 0, 2); sky_lit = clampi(_n(c, "sky_lit", 0), 0, 28); far_fleet = clampi(_n(c, "far_fleet", 0), 0, 5); fleet = clampi(_n(c, "fleet", 0), 0, 2); fleet_chain = clampi(_n(c, "fleet_chain", 0), 0, 999); ease = clampi(_n(c, "ease", -1), -1, 2); cords = clampi(_n(c, "cords", 0), 0, 127); crowns = clampi(_n(c, "crowns", 0), 0, 3); grade = clampi(_n(c, "grade", 0), 0, mini(2, crowns))
	for k in ["holds", "zooms", "streaks", "drag"]: set(k, bool(c.get_value("s", k, get(k))))
	var sp = c.get_value("s", "spots", {}); if sp is Dictionary: for k in sp: if sp[k] is Vector2 and k is String: spots[k] = sp[k]
	for k in ["known", "wins", "times", "knots"]: var d = c.get_value("s", k, {}); if d is Dictionary: set(k, d)
	var d = c.get_value("s", "keys", {}); if d is Dictionary: for k in KEYS: if d.get(k) is int: keys[k] = d[k]
func _n(c: ConfigFile, k: String, or_: int) -> int: var v = c.get_value("s", k, or_); return int(v) if v is int or v is float else or_
## how far he has come: GO ON on the title starts there
func reach(k: int, cut := 0) -> void: if k > far: far = k; cords = cut; write()
func write() -> void:
	if off: return      # pictures and tests leave nothing behind
	var c := ConfigFile.new(); for k in ["sound", "air", "shake", "flash", "full", "level", "lesson", "known", "keys", "wins", "best", "best_b", "look", "tap", "stick", "far", "buzz", "crowns", "grade", "ease", "times", "knots", "map", "holds", "zooms", "streaks", "drag", "spots", "cords", "far_sky", "sky", "sky_lit", "far_fleet", "fleet", "fleet_chain", "far_duel", "far_way", "duel", "duel_chain"]: c.set_value("s", k, get(k))
	broken = c.save(FILE) != OK
## the key was pressed: which button is it?
func button(code: int) -> String:
	for k in keys: if keys[k] == code: return k
	for k in ALSO: if code in ALSO[k]: return k
	return ""
func held(k: String) -> bool:
	if Input.is_physical_key_pressed(keys[k]): return true
	for q in ALSO[k]: if q not in keys.values() and Input.is_physical_key_pressed(q): return true
	return false
func name_of(k: String) -> String:
	var c: int = keys[k]; var l := DisplayServer.keyboard_get_label_from_physical(c) if not OS.has_feature("web") and DisplayServer.get_name() != "headless" else 0; return OS.get_keycode_string(l if l else c).to_upper()
func bind(k: String, code: int) -> void:
	for q in keys: if keys[q] == code: keys[q] = keys[k]      # taken: they swap
	keys[k] = code; write()
