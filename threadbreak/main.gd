extends Node3D
# THREADBREAK. The rules live in sim/ (fixed steps, no picture), the picture in view/ (reads the rules, never writes to them). This file joins them: buttons in, events out, camera, stops, retries.
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd")
const Place := preload("res://view/place.gd"); const Weaver := preload("res://view/weaver.gd"); const Beast := preload("res://view/beast.gd"); const Yarn := preload("res://view/thread.gd"); const Bits := preload("res://view/bits.gd"); const Hud := preload("res://view/hud.gd"); const Sfx := preload("res://view/sfx.gd")
const HINT := {      # what, keyboard, thumbs, pad
	"move": ["RUN", "A  D", "left thumb", "left stick"], "jump": ["JUMP", "SPACE", "the arrow", "A / cross"], "thread": ["HOLD THE THREAD, LET GO ON THE WAY UP", "hold K or right mouse", "hold the big button", "hold R2"],
	"again": ["CATCH THE NEXT ONE IN THE AIR", "hold, let go, hold", "hold, let go, hold", "hold, let go, hold"], "zip": ["THREAD, THEN DASH: SLINGSHOT", "hold K, press L", "hold the big one, press the double arrow", "hold R2, press B / circle"], "break": ["SPEED BREAKS THINGS", "L or shift: dash", "the double arrow", "B / circle: dash"],
	"boss": ["HIT ITS BACK FROM ABOVE", "J or left mouse", "the blade", "X / square"], "wall": ["IT CRASHED: NOW!", "J or left mouse", "the blade", "X / square"], "burn": ["THE FLOOR BURNS: STAY ON THE THREAD", "", "", ""] }
var w: World; var pl: Player; var boss: Boss; var pilot; var place; var weaver; var beast; var thread; var bits; var hud; var sfx; var cam := Camera3D.new()
var mode := "title"; var pad := false; var pressed := {}; var acc := 0.0; var stop := 0.0; var slow := 1.0; var clock := 0.0; var best := 0.0; var new_best := false; var win_t := 0.0; var chain := 0; var hint := ""; var seen := {}
var cp := Vector3(0, 4, 21); var trauma := 0.0; var push := Vector2.ZERO; var step_d := 0.0; var trail := 0.0; var auto := false; var shots := {}; var shot_dir := ""; var started := 0.0; var room := 0.0; var fps_t := []; var frames := 0; var zoom := 0.0; var idle := false; var burn_t := 0.0; var level := 0; var slow_t := 0.0; var calm_t := 0.0; var worst_ok := false; var look := ""

func _ready() -> void:
	seed(7); var args := OS.get_cmdline_user_args(); auto = args.has("--auto")
	for a in args: if a.begins_with("--shots="): shot_dir = a.trim_prefix("--shots=")
	for a in args: if a.begins_with("--at="): for q in a.trim_prefix("--at=").split(","): shots[float(q)] = true
	for a in args: if a.begins_with("--zoom="): zoom = float(a.trim_prefix("--zoom="))
	idle = args.has("--idle")
	if args.has("--beast"): look = "beast"
	w = World.new(); w.build(); pl = Player.new(); pl.w = w; boss = Boss.new(); boss.setup(w, pl, 7); pilot = Pilot.new(); pilot.w = w; pilot.pl = pl; pilot.b = boss
	place = Place.new(); add_child(place); place.build(w); weaver = Weaver.new(); add_child(weaver); beast = Beast.new(); add_child(beast); beast.setup(place); thread = Yarn.new(); add_child(thread); bits = Bits.new(); add_child(bits)
	if hud_big(): get_viewport().scaling_3d_scale = 0.8
	cam.fov = 36; cam.far = 160; cam.near = 0.5; add_child(cam); cam.make_current(); sfx = Sfx.new(); add_child(sfx); var layer := CanvasLayer.new(); add_child(layer); hud = Hud.new(); hud.m = self; layer.add_child(hud)
	if args.has("--touch"): hud.touch = true
	var c := ConfigFile.new(); if c.load("user://best.cfg") == OK: best = c.get_value("t", "best", 0.0)
	if args.has("--title"): auto = false
	if auto:
		begin(); if args.has("--boss"): pl.check = 5; pl.spawn(w.checks[5])
	else: pl.spawn(w.checks[0]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0))
	cp = _want(); Engine.max_fps = 0
func hud_big() -> bool: return OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")
func begin() -> void:
	mode = "play"; clock = 0; pl.deaths = 0; pl.check = 0; chain = 0; seen = {}; boss.reset(); for s in w.solids: if s.kind == "gate": s.on = true
	pl.spawn(w.checks[0]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); hud.bar = 1; hud.bar2 = 1; sfx.start(); sfx.play("go", -4); cp = _want(); w.events.clear()
func press(k: String) -> void: pressed[k] = true
func _input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed and _wake(): return
		hud.finger(e.index, e.position, e.pressed, false)
	elif e is InputEventScreenDrag: hud.finger(e.index, e.position, true, true)
	elif e is InputEventKey and e.pressed and not e.echo:
		pad = false; hud.touch = false; if _wake(): return
		match e.physical_keycode:
			KEY_SPACE: press("jump")
			KEY_K, KEY_X: press("thread")
			KEY_L, KEY_C, KEY_SHIFT: press("dash")
			KEY_J, KEY_Z: press("hit")
			KEY_R: if mode == "play": pl.die("again")
			KEY_M: sfx.muted = not sfx.muted
	elif e is InputEventMouseButton and e.pressed and not hud.touch:
		if _wake(): return
		if e.button_index == MOUSE_BUTTON_LEFT: press("hit")
		elif e.button_index == MOUSE_BUTTON_RIGHT: press("thread")
	elif e is InputEventJoypadButton and e.pressed:
		pad = true; hud.touch = false; if _wake(): return
		match e.button_index:
			JOY_BUTTON_A: press("jump")
			JOY_BUTTON_X: press("hit")
			JOY_BUTTON_B: press("dash")
			JOY_BUTTON_RIGHT_SHOULDER, JOY_BUTTON_LEFT_SHOULDER: press("thread")
	elif e is InputEventJoypadMotion and e.axis == JOY_AXIS_TRIGGER_RIGHT and e.axis_value > 0.4 and not seen.get("r2", false): seen["r2"] = true; pad = true; press("thread")
	elif e is InputEventJoypadMotion and e.axis == JOY_AXIS_TRIGGER_RIGHT and e.axis_value < 0.3: seen["r2"] = false
func _wake() -> bool:
	sfx.start(); if auto: return true
	if mode == "title" or mode == "win" and win_t > 1.2: begin(); return true
	return mode == "win"
func _buttons() -> Dictionary:
	if auto and idle and boss.on: return {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}
	if auto or mode == "title": return pilot.input(T.DT)
	var k := func(a: Array) -> bool: return a.any(func(q): return Input.is_physical_key_pressed(q))
	var x := float(k.call([KEY_D, KEY_RIGHT])) - float(k.call([KEY_A, KEY_LEFT])); var y := float(k.call([KEY_W, KEY_UP])) - float(k.call([KEY_S, KEY_DOWN]))
	var j := Vector2(Input.get_joy_axis(0, JOY_AXIS_LEFT_X), -Input.get_joy_axis(0, JOY_AXIS_LEFT_Y)); if j.length() > 0.22: x = j.x; y = j.y
	if hud.stick_f >= 0: x = hud.stick.x; y = hud.stick.y
	var i := {"x": x, "y": y, "jump": k.call([KEY_SPACE]) or hud.down.get("jump", false) or Input.is_joy_button_pressed(0, JOY_BUTTON_A), "thread": k.call([KEY_K, KEY_X]) or hud.down.get("thread", false) or not hud.touch and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) or Input.get_joy_axis(0, JOY_AXIS_TRIGGER_RIGHT) > 0.35 or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER) or Input.is_joy_button_pressed(0, JOY_BUTTON_LEFT_SHOULDER)}
	for q in ["jump", "thread", "dash", "hit"]: i[q + "_p"] = pressed.get(q, false)
	if i.thread_p: i.thread = true
	pressed.clear(); return i

func _process(real: float) -> void:
	_ease(real); real = minf(real, 0.05); started += real; if shot_dir != "": real = 1.0 / 60.0
	frames += 1; var dt := real
	if stop > 0: stop -= real; dt = 0.0
	slow = move_toward(slow, 1.0, real * 0.9); acc += dt * slow
	while acc >= T.DT and stop <= 0: acc -= T.DT; _step()
	var f := clampf(acc / T.DT, 0, 1); _show(real, dt * slow, f)
	if shot_dir != "": _shoot()
func _step() -> void:
	if mode != "win" or boss.t < 0.1: pl.tick(_buttons(), T.DT)
	else: pl.tick({"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit_p": false}, T.DT)
	boss.tick(T.DT); w.tick(T.DT)
	if mode == "play": if not pl.dead: clock += T.DT
	if mode == "title" and pl.p.x > 165: pl.spawn(w.checks[0]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want()
	if pl.ground: for k in w.checks.size(): if pl.p.x > w.checks[k].x and k > pl.check: pl.check = k
	if pl.dead and pl.dead_t > T.RETRY: _again()
	var ev := w.events; w.events = []; for e in ev: _event(e)
	hint = ""; if mode == "play":
		for h in w.hints: if pl.p.x > h[0] and pl.p.x < h[1] and pl.p.x < 170: hint = h[2]
		if boss.on: hint = "" if hud.word_t < 1.5 else "burn" if boss.phase == 2 and burn_t < 4.0 else "wall" if boss.st == "crash" and boss.phase == 0 else "boss" if boss.fight_t < 6 and boss.hp > boss.HP * 0.97 else ""
		burn_t = burn_t + T.DT if boss.phase == 2 else 0.0
func _again() -> void:
	var at: Vector2 = w.checks[pl.check]; if boss.on or boss.hp < boss.HP: boss.reset(); boss.rng.seed = 7 + pl.deaths; hud.bar = 1; hud.bar2 = 1
	pl.spawn(at); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); bits.ring(pl.p, 2.4); if absf(at.x - cp.x) > 30: cp = _want()
func shake(k: float, dir := Vector2.ZERO) -> void: trauma = minf(1.0, trauma + k); push += dir

func _event(e: Dictionary) -> void:
	var p: Vector2 = e.get("p", pl.p); var feet := pl.p - Vector2(0, T.HY); var tone := Yarn.tone(pl.air_n)
	match e.type:
		"jump": sfx.play("jump", -10); weaver.squash = -0.22; bits.dust(feet, 4, 2.0, 0.5)
		"land": if e.speed > 0.12: sfx.play("land", -13 + minf(8, e.speed * 5)); weaver.squash = minf(0.42, 0.14 + e.speed * 0.22); bits.dust(feet, 3 + int(minf(8, e.speed * 6)), 3.5, 0.6); if e.speed > 1.1: shake(0.16, Vector2(0, -0.12))
		"dash": sfx.play("dash", -7); bits.ring(p, 1.1, Color(0.6, 0.9, 1.0), 0.18); bits.sparks(p, -e.d, 5, 7, Color(0.6, 0.9, 1.0)); push += -e.d * 0.12
		"catch": sfx.play("catch", -5); thread.caught(); bits.flash(e.a.p, 2.2, Color(0.6, 0.95, 1.0), 0.14); bits.sparks(e.a.p, Vector2.ZERO, 6, 6, Color(0.6, 0.95, 1.0))
		"let_go": thread.snap(p, _last_a, tone); sfx.play("gold" if e.gold else "let_go", -6 if e.gold else -9); if e.gold: bits.ring(p, 1.8, Color(1.0, 0.75, 0.3), 0.28); bits.sparks(p, -pl.v.normalized(), 9, 10); shake(0.08); hud.pop(Vector3(p.x, p.y + 1, 0), "GOLD", Color(1, 0.8, 0.35), 30)
		"zip": sfx.play("zip", -5); thread.shake = 1.0
		"sling": sfx.play("sling", -4); thread.snap(p, p, tone); bits.ring(p, 2.2, Color(1.0, 0.75, 0.3), 0.3); bits.sparks(p, -pl.v.normalized(), 14, 13); shake(0.22, pl.v.normalized() * 0.2)
		"swing": sfx.play("swing", -10); bits.arc(p, e.d, T.H_REACH * 0.92, tone); weaver.hitk = 1.0; weaver.hitd = e.d
		"smash": sfx.play("smash", -3); var c: Vector2 = e.s.r.get_center(); for i in 5: bits.bits(Vector2(c.x, e.p.y + (i - 2) * 0.8), 6, 12); bits.dust(Vector2(c.x, e.p.y), 12, 5, 1.6); bits.flash(e.p, 5); shake(0.6, e.v.normalized() * 0.4); stop = 0.07
		"boss_hit":
			var heavy: bool = e.heavy; if e.why != "crash": stop = maxf(stop, T.STOP_H if heavy else T.STOP_L); beast.kick += e.d * (0.45 if heavy else 0.24); shake(0.34 if heavy else 0.18, e.d * (0.24 if heavy else 0.12)); sfx.play("heavy" if heavy else "hit", -3 if heavy else -5, 1.0 + 0.045 * mini(pl.air_n, 8), 0.03); bits.sparks(p, -e.d, 16 if heavy else 8, 17); bits.flash(p, 3.0 if heavy else 1.8); hud.pop(Vector3(p.x, p.y + 0.6, 1), str(int(round(e.dmg))), tone if e.why == "slash" else Color(0.5, 0.95, 1.0), 34 + minf(34, e.dmg)); chain = maxi(chain, pl.air_n)
		"parry": sfx.play("parry", -4); stop = 0.06; bits.ring(p, 2.4, Color(0.4, 0.95, 1.0), 0.3); bits.flash(p, 3.5, Color(0.6, 0.97, 1.0)); shake(0.2); hud.pop(Vector3(p.x, p.y + 0.6, 1), "RETURN", Color(0.5, 0.95, 1.0), 32)
		"hurt": sfx.play("hurt", -2); stop = 0.09; shake(0.55); hud.hurt = 1.0; weaver.hurt = 0.4; bits.sparks(p, Vector2.ZERO, 14, 12, Color(1, 0.35, 0.2)); bits.flash(p, 2.8, Color(1, 0.4, 0.25))
		"die": sfx.play("die", -4); bits.sparks(p, Vector2.ZERO, 26, 13, Color(1, 0.4, 0.25)); bits.ring(p, 3.2, Color(1, 0.35, 0.2), 0.4); shake(0.4)
		"roar": sfx.play("roar", -1); shake(0.7); hud.say("THE STAMPEDE", Color(1, 0.55, 0.25)); bits.ring(p, 9, Color(1.0, 0.5, 0.25), 0.6, 0.06)
		"phase": sfx.play("roar", 0, 0.92 - 0.08 * e.n); shake(0.9); stop = 0.12; bits.ring(p, 9, Color(1.0, 0.4, 0.2), 0.6, 0.08); bits.bits(p + Vector2(0, 1), 22, 13); bits.sparks(p, Vector2.UP * -1, 24, 18)
		"tell":
			if e.k == "charge": sfx.play("rev", -4, 1.0 + 0.1 * boss.phase, 0.02); bits.dust(Vector2(boss.x - boss.face * 2, boss.y), 12, 6, 1.4)
			elif e.k == "shake": sfx.play("shake", -5)
			else: sfx.play("growl", -5)
		"charge": sfx.play("charge", -2); bits.dust(Vector2(boss.x - boss.face * 2.6, boss.y), 12, 7, 1.6); shake(0.2)
		"brake": sfx.play("growl", -4, 1.3); bits.sparks(p, Vector2(boss.face, 0.4), 18, 12)
		"crash": sfx.play("crash", -1); shake(0.95, Vector2(boss.face * 0.6, 0)); stop = 0.08; bits.bits(p, 24, 13); bits.dust(p, 18, 6, 2.0); bits.flash(p, 6)
		"stomp": sfx.play("stomp", -1); shake(0.75, Vector2(0, -0.4)); bits.dust(p, 20, 9, 1.4); bits.ring(p + Vector2(0, 0.3), 4.5, Color(1, 0.65, 0.3), 0.3)
		"spit": sfx.play("spit", -3); bits.flash(p, 3.0, Color(1, 0.5, 0.2)); shake(0.2)
		"shake": bits.ring(p, 5.0, Color(1, 0.3, 0.15), 0.25, 0.2); shake(0.4); sfx.play("heavy", -6)
		"buck": sfx.play("growl", -6, 1.4); sfx.play("dash", -8)
		"fizz": sfx.play("fizz", -14); bits.sparks(p, Vector2.ZERO, 4, 6)
		"boss_die": sfx.play("boom", 0); sfx.play("roar", -4, 0.7); stop = 0.22; slow = 0.22; shake(1.0); for i in 6: bits.bits(p + Vector2(randf() - 0.5, randf()) * 3, 14, 17); bits.sparks(p, Vector2.ZERO, 40, 24); bits.dust(p, 26, 9, 3.0); bits.ring(p, 14, Color(1, 0.7, 0.35), 0.9, 0.08); bits.flash(p, 14, Color(1, 0.9, 0.7), 0.25); mode = "win"; win_t = -1.6; new_best = best <= 0 or clock < best; if new_best and not auto: best = clock; var c := ConfigFile.new(); c.set_value("t", "best", best); c.save("user://best.cfg")
var _last_a := Vector2.ZERO

func _want() -> Vector3:
	var p := pl.p; var x := p.x + clampf(pl.v.x * 0.24, -5.5, 5.5) + pl.face * 1.3; var y := p.y + 2.3 + clampf(pl.v.y * 0.05, -1.6, 0.8); var z := 18.6 + clampf(pl.speed() - 10, 0, 16) * 0.16; if pl.a: x = lerpf(x, pl.a.p.x, 0.3); y = lerpf(y, pl.a.p.y - 4.0, 0.35); z += 1.4
	var ar := w.ARENA; room = clampf((p.x - ar.position.x + 1) / 5.0, 0, 1) if not boss.on else 1.0
	if room > 0:
		var bx := lerpf(p.x, boss.x, 0.42) if boss.hp > 0 else p.x; var gap := absf(p.x - boss.x); var zz := clampf(17 + gap * 0.44, 22, 35); var asp := get_viewport().get_visible_rect().size.aspect(); var hw := zz * tan(deg_to_rad(18)) * asp
		bx = clampf(bx, ar.position.x + hw - 3, ar.end.x - hw + 3) if hw * 2 < ar.size.x + 6 else ar.get_center().x; x = lerpf(x, bx, room); y = lerpf(y, ar.position.y + 5.6 + (p.y - ar.position.y) * 0.22, room); z = lerpf(z, zz, room)
	if hud.touch and mode == "play": y -= 1.3 + room * 0.9; z += 1.6 * room; x += 1.6 * room * clampf((x - ar.get_center().x) / 6.0, 0, 1) * 1.6      # the thumbs cover the lower right corner: what matters stays above it
	return Vector3(x, y, z)
func _show(real: float, dt: float, f: float) -> void:
	var at := pl.prev.lerp(pl.p, f); if pl.a: _last_a = pl.a.p
	weaver.tick(maxf(dt, 0.0005), w.time, pl, at)
	var hand := Vector2(weaver.hand.x, weaver.hand.y); var held = pl.a.p if pl.a else null; var slack := 0.0; var ten := 0.0
	if pl.a: slack = maxf(0, pl.length - at.distance_to(pl.a.p)) * 0.6; ten = clampf(pl.speed() / 22.0, 0.15, 1) if slack < 0.1 else 0.0
	thread.tick(dt, w.time, hand, held, slack, ten, Yarn.tone(pl.air_n), pl.aim.p if pl.aim and mode == "play" and not pl.dead and pl.a == null else null)
	place.tick(dt, w.time, pl.aim, pl.a, pl.p); beast.tick(dt, w.time, boss, lerpf(boss.px, boss.x, f), boss.waves, boss.bolts, f); bits.tick(dt, Vector3(at.x, at.y, 0))
	if pl.ground and absf(pl.v.x) > 2: step_d += absf(pl.v.x) * dt; if step_d > 1.8: step_d = 0; sfx.play("step", -19, 1.0, 0.1)
	if (pl.speed() > 15 or pl.dash_t > 0) and dt > 0 and not pl.dead: trail += dt; if trail > 0.014: trail = 0; bits.put("spark", at, pl.v * 0.10, 0.22, 0.13, Yarn.tone(pl.air_n) * Color(0.6, 0.6, 0.6), 0, 0, -0.4)
	if boss.on and boss.st == "charge" and dt > 0 and randf() < 0.6: bits.sparks(Vector2(boss.x - boss.face * 1.6, boss.y + 0.1), Vector2(-boss.face, 0.5), 2, 9); bits.dust(Vector2(boss.x - boss.face * 2.4, boss.y), 1, 2, 1.2)
	if mode == "win": win_t += real
	sfx.level("wind", clampf((pl.speed() - 8) / 20, 0, 1) * 0.55, real, 0.85 + pl.speed() * 0.016); sfx.level("hum", ten * 0.16 if pl.a else 0.0, real, 0.85 + 0.4 * ten + 0.3 * clampf(6 / maxf(pl.length, 2.6), 0, 1.6)); sfx.level("place", 0.20, real)
	# the camera: soft, a little ahead of him, never shaking so much that he cannot be read
	var to := _want(); var k := 1 - exp(-real * (6.5 if room < 0.5 else 5.0)); cp.x = lerpf(cp.x, to.x, k); cp.y = lerpf(cp.y, to.y, 1 - exp(-real * 5.0)); cp.z = lerpf(cp.z, to.z, 1 - exp(-real * 2.6)); trauma = maxf(0, trauma - real * 1.9); push = push.lerp(Vector2.ZERO, 1 - exp(-13 * real)); var s := trauma * trauma * 0.5; var tt := started * 31
	cam.position = cp + Vector3(sin(tt * 1.1) * s + push.x, cos(tt * 1.37) * s + push.y, 0); cam.rotation = Vector3(-0.035, 0, sin(tt * 0.9) * s * 0.018)
	if frames < 5: cam.position = Vector3([196, 40, 214, 100][frames - 1], 12, 34); bits.sparks(Vector2(196, 10), Vector2.UP, 3, 4); bits.dust(Vector2(196, 8), 2, 2, 1); bits.bits(Vector2(196, 9), 2, 3); bits.ring(Vector2(196, 10), 2); bits.flash(Vector2(196, 10), 2)      # everything is drawn once behind the curtain, so that nothing stands still later
	if zoom > 0: cam.position = Vector3(boss.x, boss.y + 2.4, zoom) if look == "beast" else Vector3(at.x, at.y + 0.2, zoom)

## the picture gives way before the game does: fewer points, then no soft light, then no shadows. Only looks.
func _ease(real_: float) -> void:
	if shot_dir != "" or started < 3.0 or level >= 4: return
	if real_ > 0.021: slow_t += real_
	else: slow_t = maxf(0, slow_t - real_ * 0.7)
	if slow_t < 1.6: return
	slow_t = 0; level += 1; var v := get_viewport()
	if level == 1: v.scaling_3d_scale = 0.75
	elif level == 2: place.env.glow_enabled = false; v.msaa_3d = Viewport.MSAA_DISABLED
	elif level == 3: v.scaling_3d_scale = 0.55
	elif level == 4: place.key.shadow_enabled = false
func _shoot() -> void:      # --auto --shots=DIR --at=1.5,3 : the pilot plays, pictures at those seconds (every frame is 1/60 s, however slow the machine)
	var t := frames / 60.0; var near := false; for q in shots: near = near or absf(q - t) < 0.09
	get_viewport().disable_3d = not near      # only the pictures cost anything
	for q in shots.keys(): if t >= q: shots.erase(q); await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("%s/s_%06.2f.png" % [shot_dir, q]); print("shot %.2f %s x %.0f hp %d hearts %d %s" % [q, mode, pl.p.x, boss.hp, pl.hearts, boss.st], " calls ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	if shots.is_empty(): get_tree().quit()
