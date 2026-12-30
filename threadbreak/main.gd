extends Node3D
# THREADBREAK. The rules live in sim/ (fixed steps, no picture), the picture in view/ (reads the rules, never writes to them), the line to a friend in net/. This file joins them: buttons in, events out, camera, stops, rounds.
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Race := preload("res://sim/race.gd"); const Runner := preload("res://sim/runner.gd"); const Tracks := preload("res://sim/tracks.gd")
const Place := preload("res://view/place.gd"); const Weaver := preload("res://view/weaver.gd"); const Beast := preload("res://view/beast.gd"); const Yarn := preload("res://view/thread.gd"); const Bits := preload("res://view/bits.gd"); const Marks := preload("res://view/marks.gd"); const Hud := preload("res://view/hud.gd"); const Signs := preload("res://view/signs.gd"); const Look := preload("res://view/debug.gd"); const K := preload("res://sim/attacks.gd"); const Sfx := preload("res://view/sfx.gd"); const Menu := preload("res://view/menu.gd"); const Prefs := preload("res://view/prefs.gd")
const Cords := preload("res://view/cords.gd"); const Works := preload("res://view/works.gd"); const Tally := preload("res://sim/tally.gd")
const King := preload("res://sim/king.gd"); const KingPilot := preload("res://sim/pilot_king.gd"); const KingView := preload("res://view/king.gd"); const Court := preload("res://view/court.gd")
const Room := preload("res://net/room.gd"); const Friend := preload("res://net/friend.gd")
const Pups := preload("res://view/puppets.gd"); const StrongV := preload("res://view/strong.gd"); const Backstage := preload("res://view/stage.gd"); const WristV := preload("res://view/wrist.gd")
## 3.2: how hard he wants it, chosen before the first run: 0 CALM, 1 FAIR, 2 FIERCE. What it changes: MOST here, TELL in sim/puppets.gd, EASE in sim/king.gd, the fire in sim/journey.gd
const EASE := ["CALM", "FAIR", "FIERCE"]; const MOST := [6, 4, 3]
## the first steps: five words on top that go out one by one because he has done them. Nothing to read, nothing to wait for
const STEPS := [["move", "RUN"], ["jump", "JUMP"], ["thread", "THREAD"], ["pup", "BLADE"], ["dash", "DASH"]]
const HINT := {      # what, keys (%s: his own), thumbs, pad. A hint goes when he has done the thing.
	"low": ["LOW BAR: GET READY", "%jump", "the arrow", "A / cross"], "now": ["JUMP!", "%jump", "the arrow", "A / cross"], "high": ["STAY DOWN", "do not jump", "do not jump", "do not jump"], "move": ["RUN", "A  D", "left thumb", "left stick"], "jump": ["JUMP", "%jump", "the arrow", "A / cross"], "thread": ["HOLD THE THREAD, LET GO ON THE WAY UP", "hold %thread or a mouse button", "hold the big button", "hold R2"],
	"again": ["CATCH THE NEXT ONE IN THE AIR", "hold, let go, hold", "hold, let go, hold", "hold, let go, hold"], "zip": ["THREAD, THEN DASH: SLINGSHOT", "hold %thread, press %dash", "hold the big one, press the double arrow", "hold R2, press B / circle"], "break": ["SPEED BREAKS THINGS", "%dash: dash", "the double arrow", "B / circle: dash"],
	"p_hit": ["A PUPPET: HIT IT", "%hit or left mouse", "the blade", "X / square"], "p_star": ["HIT ON THE GOLD STAR, OR JUMP", "%hit or %jump", "the blade, or the arrow", "X / square, or A / cross"], "p_red": ["OUT OF THE RED", "run, or %dash", "run, or the double arrow", "run, or B / circle"], "p_string": ["FROM ABOVE: CUT ITS STRING", "%jump, then %hit", "the arrow, then the blade", "A / cross, then X / square"], "p_king": ["KNOCK THEM INTO HIM", "%hit until it flies", "the blade until it flies", "X / square until it flies"], "easier": ["TOO HARD? CHOOSE CALM", "ESC, then HOW HARD", "the two lines on top, then HOW HARD", "START, then HOW HARD"],
	"signal": ["JUMP ON THE TRAIN", "%jump", "the arrow", "A / cross"], "press": ["IT HITS, IT RISES: THEN GO", "wait for the red line to go out", "wait for the red line to go out", "wait for the red line to go out"], "wheel": ["RIDE THE WHEEL UP, JUMP TO THE NEXT", "%jump", "the arrow", "A / cross"],
	"cart": ["TAKE THE OPEN GLOVE: IT CARRIES YOU", "hold %thread, let go where you point", "hold the big button, let go where you point", "hold R2, let go where you point"], "relay": ["HIT IT: YOUR DASH COMES BACK", "%hit in the air, or %thread on its ring", "the blade in the air, or the big button", "X / square in the air, or R2"], "wrist": ["HIS HAND SWEEPS: TAKE HIS WRIST", "%thread when it opens, or stay low", "the big button when it opens, or stay low", "R2 when it opens, or stay low"],
	"rail": ["LAND ON THE ROPE: IT CARRIES YOU", "%jump from the top step", "the arrow from the top step", "A / cross from the top step"], "shield": ["NOT FROM THE FRONT: GET BEHIND IT", "%jump over it, then %hit", "the arrow over it, then the blade", "A / cross over it, then X / square"], "drum": ["HIT THE WINCH: THE LIFT IS YOURS", "%hit, then stand on it", "the blade, then stand on it", "X / square, then stand on it"],
	"pad": ["LAND ON THE PINCUSHION", "%jump on it", "the arrow, land on it", "A / cross, land on it"], "climb": ["HOLD TOWARDS THE WALL: CLIMB", "hold D", "hold the thumb towards it", "hold the stick towards it"], "kick": ["FROM WALL TO WALL", "%jump at each wall", "the arrow at each wall", "A / cross at each wall"], "sail": ["IN THE AIR, HOLD: THE SCARF CARRIES YOU", "hold %jump", "hold the arrow", "hold A / cross"],
	"grab": ["THREAD ON YOUR RIVAL: FLY PAST", "%thread", "the big button", "R2"],
	"boss": ["GET BEHIND IT OR ABOVE IT, AND HIT", "%hit or left mouse", "the blade", "X / square"], "wall": ["IT CRASHED: NOW!", "%hit or left mouse", "the blade", "X / square"], "burn": ["THE FLOOR BURNS: STAY ON THE THREAD", "", "", ""],
	"bolt": ["BOLTS: ONE CALM BLOW SENDS THEM BACK", "wait for it, then %hit", "wait for it, then the blade", "wait for it, then X / square"],
	"clank": ["ITS FRONT IS PLATED: THE HEAVY ONE CUTS", "hold %hit, let go", "hold the blade, let go", "hold X / square, let go"], "parry": ["GOLD STAR: HIT WHEN THE RING CLOSES", "%hit or left mouse, not before", "the blade, not before", "X / square, not before"], "counter": ["NOW HIT BACK", "%hit or left mouse", "the blade", "X / square"], "fall": ["IT IS DOWN: HIT IT!", "%hit or left mouse", "the blade", "X / square"],
	"down": ["FROM ABOVE: BOUNCE ON IT", "down and %hit", "thumb down and the blade", "down and X / square"], "stone": ["YOU ARE THE STONE: HIT NOW", "%hit or left mouse", "the blade", "X / square"], "horn": ["THREAD ON ITS HORN, THEN HIT", "hold %thread, press %hit", "hold the big one, press the blade", "hold R2, press X / square"], "trap": ["STRING A TRAP IN ITS WAY", "down and %thread, on the floor", "thumb down and the big button", "L1, or down and R2"],
	"iron": ["HIT THE IRON: IT FALLS", "%jump, then %hit", "the arrow, then the blade", "A / cross, then X / square"], "other": ["NOW THREAD ON THE OTHER END", "%jump, then %thread", "the arrow, then the big button", "jump, then R2"], "leave": ["LEAVE THIS THREAD TIED", "keep holding, down and %jump", "keep holding, thumb down and the arrow", "keep holding, L1"], "stand": ["DOWN DRAWS IT, JUMP LETS FLY", "hold down, then %jump", "thumb down, then the arrow", "stick down, then A / cross"], "last": ["", "", "", ""],
	"over": ["OVERDRIVE: HIT ITS ENGINE, OR BE HIGH UP", "%hit from above", "the blade, from above", "X / square, from above"], "part": ["THIS PART IS LOOSE: HIT IT HARD", "hold %hit, let go", "hold the blade, let go", "hold X / square, let go"], "gear": ["LAND ON THE PLATE: THE GEAR RUNS", "jump on it", "jump on it", "jump on it"], "lift": ["THE BALCONIES GO UP NOW", "ride one, thread from up there", "ride one, thread from up there", "ride one, thread from up there"], "unbound": ["UNBOUND: THROUGH THE BEAST", "hold %hit to the end, let go", "hold the blade to the end, let go", "hold X / square to the end, let go"], "steal": ["IT RUNS: THREAD ON ITS HORN", "%thread when it is near", "the big button when it is near", "R2 when it is near"] }
## what hurt him: a word at once, and what helps against it when he comes back
const WHY := {"charge": "RUN DOWN", "gore": "HORNS", "tail": "TAIL", "wave": "WAVE", "bolt": "BOLT", "shake": "SHAKEN OFF", "fire": "FIRE", "signal_low": "TOO LOW", "signal_high": "TOO HIGH", "press": "CRUSHED", "puppet": "CUT", "drop": "SQUASHED", "needle": "STUNG"}
const LOST := {"needle": ["A NEEDLE GOT YOU", "red row: wait below it, then go", "red row: wait below it, then go", "red row: wait below it, then go"], "puppet": ["A PUPPET CUT YOU", "hit it first, or %hit on the gold star", "hit it first, or the blade on the gold star", "hit it first, or X / square on the gold star"], "drop": ["A PUPPET FELL ON YOU", "red floor: run, or %dash", "red floor: run, or the double arrow", "red floor: run, or B / circle"], "signal_low": ["THE LOW BAR HIT YOU", "jump when its lamp comes near", "jump when its lamp comes near", "jump when its lamp comes near"], "signal_high": ["THE HIGH BAR HIT YOU", "do not jump: run under it", "do not jump: run under it", "do not jump: run under it"], "press": ["THE PRESS GOT YOU", "it hits, it rises: then go", "it hits, it rises: then go", "it hits, it rises: then go"], "climb": ["THE FIRE CAUGHT YOU", "thread to thread, do not stop", "thread to thread, do not stop", "thread to thread, do not stop"], "charge": ["IT RAN YOU DOWN", "get above it, or %hit as the ring closes", "get above it, or the blade as the ring closes", "get above it, or X / square as the ring closes"], "gore": ["THE HORNS GOT YOU", "get above it, or %hit as the ring closes", "get above it, or the blade as the ring closes", "get above it, or X / square as the ring closes"], "tail": ["THE TAIL GOT YOU", "jump over it, or %hit as the ring closes", "jump over it, or the blade as the ring closes", "jump over it, or X / square as the ring closes"], "wave": ["THE WAVE GOT YOU", "jump over it", "jump over it", "jump over it"], "bolt": ["A BOLT GOT YOU", "one calm blow sends it back", "one calm blow sends it back", "one calm blow sends it back"], "shake": ["IT SHOOK YOU OFF", "leave the red ring, or dash through it", "leave the red ring, or dash through it", "leave the red ring, or dash through it"], "fire": ["THE FLOOR BURNS", "stay on the thread", "stay on the thread", "stay on the thread"]}
const NEED := 2      # races to win
## the race and the friend online are set aside at the owner's wish (2026-12-26). Everything is still here and still tested: --race on the command line, ?race=1 on the web
const Guide := preload("res://view/guide.gd"); var guide := Guide.new()      # what to do now: one sign on the thing itself
const Art := preload("res://view/art.gd"); var art = null      # a drawn look, to choose from (--art=)
var RACE := false
## THE STAMPEDE, the boss until 2.1, is set aside at the owner's wish (2026-12-27): --stampede, ?stampede=1. Code and tests stay
var STAMPEDE := false; var court = null
const Heaven := preload("res://view/heaven.gd"); const War := preload("res://view/war.gd"); const Rift := preload("res://view/rift.gd"); var heaven = null      # 6.0: THE STOLEN SKY, a chapter of its own (sim/sky.gd, view/heaven.gd)
const LOOKS := ["AUTO", "LOW", "MEDIUM", "HIGH", "ULTRA"]      # what the picture costs; AUTO follows the device
var bar_was := ""; var walk_j := false; var intro := 0.0; var lead := 0.0; var back_t := 0.0; var clack_t := 0.0; var watch; var lost := ""; var from := 0; var mag := 1.0; var final_t := 0.0; var fling_t := 0.0; var drip_t := 0.0; var steam_t := 0.0; var skid := 0.0; var frame_ms := []; var perf_ev := []; var perf := 0; var perf_at := 0
const Ghosts := preload("res://view/ghosts.gd"); const Hero := preload("res://view/hero.gd"); const Living := preload("res://view/living.gd")
var ghosts; var living; var w: World; var pl: Player; var boss; var pilot; var place; var weaver; var beast; var thread; var bits; var marks; var hud; var sfx; var menu; var prefs := Prefs.new(); var cam := Camera3D.new()
var race: Race; var demo: Runner; var rival; var yarn2; var room: Room; var friend: Friend; var score := [0, 0]; var round_ := 0; var bag := []; var asked := false; var his := false; var load_wait := false; var told := false; var last_win := -1; var gone_why := ""; var wait_t := 0.0; var send_t := 0.0; var next_t := 0.0; var beep := 9; var curtain := 0.0; var after: Callable; var close_k := false; var only_net := ""; var is_built := false; var go_t := 0.0; var met := false; var test_bot := false; var log_t := 0.0
var kind := ""; var mode := "title"; var paused := false; var pad := false; var pressed := {}; var acc := 0.0; var stop := 0.0; var slow := 1.0; var clock := 0.0; var new_best := false; var win_t := 0.0; var chain := 0; var hint := ""; var seen := {}
var rope_t := 0.0; var strong = null; var pups = null; var back_ = null; var wrists = null; var soft := 1; var run_t := 0.0; var steps_t := 0.0; var step_pop := {}      # soft: the gentlest this run has been
var cp := Vector3(0, 4, 21); var trauma := 0.0; var push := Vector2.ZERO; var step_d := 0.0; var auto := false; var shots := {}; var shot_dir := ""; var started := 0.0; var arena_k := 0.0; var frames := 0; var warm_n := 0; var zoom := 0.0; var idle := false; var burn_t := 0.0; var clank_t := 0.0; var level := 0; var slow_t := 0.0; var look := ""; var args := PackedStringArray()

var whens := {}      # --when=tie,snap : a picture just after the first two of each
var latch := preload("res://sim/latch.gd").new()
func _ready() -> void:
	Input.joy_connection_changed.connect(func(_id, there): if not there and pad: pause())      # the pad fell asleep or was pulled out: nobody is hurt meanwhile
	seed(7); args = OS.get_cmdline_user_args(); auto = args.has("--auto"); idle = args.has("--idle"); get_tree().quit_on_go_back = false
	for a in args:
		if a.begins_with("--shots="): shot_dir = a.trim_prefix("--shots=")
		if a.begins_with("--at="): for q in a.trim_prefix("--at=").split(","): shots[float(q)] = true
		if a.begins_with("--when="): for q in a.trim_prefix("--when=").split(","): whens[q] = 2
		if a.begins_with("--zoom="): zoom = float(a.trim_prefix("--zoom="))
		if a.begins_with("--net="): only_net = a.trim_prefix("--net=")
	if args.has("--beast"): look = "beast"
	test_bot = args.has("--bot"); prefs.off = shot_dir != "" or auto or test_bot; if not prefs.off: prefs.read()
	if shot_dir == "" and not auto: randomize()
	if args.has("--known"): prefs.lesson = true
	if args.has("--bare"): bare.call_deferred()
	prefs.far = int(_arg("--far=", str(prefs.far)))
	RACE = args.has("--race") or args.has("--bot") or OS.has_feature("web") and str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('race')||''", true)) != ""
	STAMPEDE = args.has("--stampede") or OS.has_feature("web") and str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('stampede')||''", true)) != ""
	if not ResourceLoader.exists(Beast.MODEL): STAMPEDE = false      # the packages go out without his model
	prefs.ease = clampi(int(_arg("--ease=", str(prefs.ease if not prefs.off else 1))), -1, 2)
	prefs.look = clampi(int(_arg("--look=", str(prefs.look))), 0, 4)
	weaver = Weaver.new() if args.has("--body=old") else Hero.new(); add_child(weaver); ghosts = Ghosts.new(); add_child(ghosts); ghosts.setup(weaver); living = Living.new(); add_child(living); rival = Weaver.new(); rival.paint = 1; add_child(rival); thread = Yarn.new(); add_child(thread); yarn2 = Yarn.new(); add_child(yarn2); bits = Bits.new(); add_child(bits)
	cam.fov = 36; cam.far = 160; cam.near = 0.5; add_child(cam); guide.setup(self); cam.make_current(); sfx = Sfx.new(); add_child(sfx); var layer := CanvasLayer.new(); add_child(layer); hud = Hud.new(); hud.m = self; layer.add_child(hud); menu = Menu.new(); menu.m = self; layer.add_child(menu)
	if args.has("--touch"): hud.touch = true
	if args.has("--debug"): dbg = Look.new(); dbg.m = self; layer.add_child(dbg)
	state_at = float(_arg("--state=", "0")); perf = int(_arg("--perf=", "0")); if args.has("--watch"): watch = load("res://tests/watch.gd").new(); watch.m = self
	settle(); dress(); Engine.max_fps = 0; var web := ""
	if OS.has_feature("web"): web = str(JavaScriptBridge.eval("(new URLSearchParams(location.search).get('room')||'')+','+(new URLSearchParams(location.search).get('net')||'')", true)); if only_net == "": only_net = web.get_slice(",", 1)
	if OS.has_feature("web") and str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('bot')||''", true)) != "": test_bot = true
	if _arg("--soak=", "") != "": soak_ = RandomNumberGenerator.new(); soak_.seed = int(_arg("--soak=", "1"))
	if auto and args.has("--duel"): chapter = "duel"; stage_sky("duel"); from = int(_arg("--from=", "0")); begin_sky()
	elif auto and args.has("--fleet"): chapter = "fleet"; stage_sky("fleet"); from = int(_arg("--from=", "0")); begin_sky()
	elif auto and args.has("--sky"): stage_sky(); from = int(_arg("--from=", "0")); begin_sky()
	elif auto and args.has("--boss"): stage_beast(); from = int(_arg("--from=", str(w.hall()))); begin_beast()
	elif auto and args.has("--way"): stage_beast(); from = int(_arg("--from=", "0")); begin_beast()
	elif auto: stage_race(int(_arg("--track=", "-1")), _arg("--level=", "normal"), false); mode = "play"
	else: attract()
	if not RACE: web = ""
	for a in args: if RACE and a.begins_with("--room="): open_room(a.trim_prefix("--room=")) if args.has("--host") else join_room(a.trim_prefix("--room="))
	var c := web.get_slice(",", 0).to_upper(); if c.length() == 4: join_room(c)
	var cr := int(_arg("--crowns=", "-1")); if cr >= 0: prefs.crowns = cr; prefs.off = true; weaver.crown(cr)      # pictures: as if so many kings had been cut down
	var sc := _arg("--menu=", ""); if sc != "" and not args.has("--boss"): menu.page = int(_arg("--page=", "0")); menu.open(sc)
func _arg(k: String, or_: String) -> String:
	for a in args: if a.begins_with(k): return a.trim_prefix(k)
	return or_
func hud_big() -> bool: return OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")
## what he chose in the settings
func settle() -> void:
	sfx.vol = pow(prefs.sound / 8.0, 1.6); sfx.air = pow(prefs.air / 6.0, 1.6)
	if shot_dir == "" and (OS.has_feature("pc") or OS.has_feature("web")) and DisplayServer.get_name() != "headless": var f := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN; if f != prefs.full: DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if prefs.full else DisplayServer.WINDOW_MODE_WINDOWED)

# ------------------------------------------------------------------ what is on the stage
func _clear() -> void:
	if place: place.queue_free()
	if beast: beast.queue_free(); beast = null
	if pups: pups.queue_free(); pups = null
	if strong: strong.queue_free(); strong = null
	if back_: back_.queue_free(); back_ = null; wrists.queue_free(); wrists = null
	if signs: signs.queue_free(); signs = null
	if cords: cords.queue_free(); cords = null
	if works: works.queue_free(); works = null
	if marks: marks.queue_free(); marks = null
	if art: art.undo(); art.free(); art = null
	heaven = null; place = null; boss = null; pilot = null; race = null; demo = null; stop = 0; slow = 1.0; acc = 0; trauma = 0; chain = 0; clock = 0; hint = ""; pressed.clear(); hud.fresh(); arena_k = 0; paused = false; bits.P.clear()
func stage_beast() -> void:
	_clear(); kind = "beast";  w = World.new(); w.king = not STAMPEDE; for q in _arg("--off=", "").split(",", false): w.off[q] = true
	w.build(); pl = Player.new(); pl.w = w
	boss = Boss.new() if STAMPEDE else King.new(); boss.setup(w, pl, 7); pilot = Pilot.new() if STAMPEDE else KingPilot.new(); if not STAMPEDE: pilot.stay = args.has("--show")
	court = null
	if not STAMPEDE: court = Court.new(); court.m = self
	if _arg("--hand=", "") != "" and ResourceLoader.exists("res://tests/hand.gd"): pilot = load("res://tests/hand.gd").new(); pilot.name_ = _arg("--hand=", "")      # one thing played for a picture or a test
	pilot.w = w; pilot.pl = pl; pilot.b = boss; pilot.rings = not args.has("--low"); pilot.style = _arg("--style=", "mix"); if _arg("--tricks=", "") != "": pilot.tricks = Array(_arg("--tricks=", "").split(","))
	pilot.react = float(_arg("--late=", str(pilot.react))); place = Place.new(); add_child(place); place.build(w); beast = Beast.new() if STAMPEDE else KingView.new(); add_child(beast); beast.setup(place); signs = Signs.new(); add_child(signs); signs.build(beast.Kit.new(), beast.mats.brass); cords = Cords.new(); add_child(cords); cords.beast = beast; cords.build(w, place, beast.Kit.new()); works = Works.new(); add_child(works); works.build(w, place, beast.Kit.new()); _marks(); _soft(); rival.visible = false; yarn2.visible = false
	if court: pups = Pups.new(); add_child(pups); pups.setup(place, beast.mats); pups.warm(); if w.strong and w.j: strong = StrongV.new(); add_child(strong); var th: Node = load("res://models/theatre.glb").instantiate(); strong.setup(place, pups.mats, load("res://view/plus.gd").paint(load("res://models/strokes.webp")), th.find_child("shut", true, false).mesh); th.free(); strong.warm()
	back_ = Backstage.new(); add_child(back_); back_.build(w, place); wrists = WristV.new(); add_child(wrists)
	var dress_: String = _arg("--art=", "iron" if STAMPEDE else wear); weaver.root.scale = Vector3.ONE * (1.12 if dress_ == "iron" else 1.36) if weaver is Weaver else Vector3.ONE * (1.34 if dress_ == "iron" else 1.48)
	if dress_ != "iron": art = Art.new(); add_child(art); art.setup(dress_, place, cam, w)
	_ease_on(); warm_n = 8; pl.spawn(w.checks[0]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want()
func stage_sky(what := "sky") -> void:
	_clear(); kind = what; court = null; w = World.new(); if what == "fleet": w.build_fleet()
	elif what == "duel": w.build_duel()
	else: w.build_sky()
	pl = Player.new(); pl.w = w; boss = Heaven.Nobody.new(); heaven = {"fleet": War, "duel": Rift}.get(what, Heaven).new(); sfx.base = -3.0 if what in ["fleet", "duel"] else 0.0
	place = heaven.new_place(); add_child(place); place.build(w); _marks(); place.marks = marks; _soft(); rival.visible = false; yarn2.visible = false; weaver.root.scale = Vector3.ONE * (1.36 if weaver is Weaver else 1.48); weaver.crown(0)
	art = Art.new(); add_child(art); art.setup("paint+", place, cam, w); heaven.setup(self); _ease_on(); warm_n = 8; pl.spawn(w.checks[0]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want()
var heard := []      # what happened in this step: the tests listen here
var chapter := "sky"      # which of the two is wanted: sky (6.0) or fleet (7.0)
func sky_now(at := 0, what := "") -> void: from = at; chapter = what if what != "" else kind if heaven else "sky"; leave_room(); menu.close(); fade(_sky_again)
func _sky_again() -> void:
	if kind != chapter: stage_sky(chapter)
	begin_sky()
func begin_sky() -> void: mode = "play"; _place_sky(from); sfx.start(); intro = heaven.INTRO if from == 0 and (not auto or args.has("--intro")) else 0.0; if intro > 0: cp = _open()
func _place_sky(at: int) -> void:
	clock = 0; pl.deaths = 0; pl.falls = 0; pl.sad = {}; intro = 0.0; lead = 0.0; pl.check = at; chain = 0; seen = {}; used = {}; hurts = 0; tally.clear(); eased = pl.numb; lost = ""; stop = 0; slow = 1.0; mag = 1.0; arena_k = 0; step_pop = {}; steps_t = 0.0; run_t = 0.0; guide.calm = 1.0; _ease_on(); marks.clear()
	if art and art.cine: art.cine.fresh()
	w.again(at); pl.spawn(w.checks[at]); rest = pl.p.y; heaven.fresh(); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); weaver.near = 0.0; hud.fresh(); cp = _want(); w.events.clear()
func stage_race(track: int, lv: String, far: bool) -> void:
	_clear(); kind = "race"; race = Race.new(); race.setup(track, lv, far); w = race.lanes[0].w; pl = race.lanes[0].pl; place = Place.new(); add_child(place); place.build(w, absi(track) % 4 if track >= 0 else 0); _marks(); _soft(); rival.visible = true; yarn2.visible = true; beep = 9; told = false; next_t = 0
	friend = Friend.new() if far else null
	if auto or test_bot: demo = Runner.new(); demo.setup(w, pl, 4 if args.has("--host") or auto else 11 + round_, 0.14 if auto else 0.1, 0.0, 0.5 if args.has("--host") or auto else 0.3)
	warm_n = 2; weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); rival.reset(Vector3(pl.p.x - 1.8, pl.p.y, 0)); cp = _want()
func _marks() -> void: marks = Marks.new(); add_child(marks); marks.setup(place, w)
func _soft() -> void: _paint()      # what the device could not hold in the last place it will not hold in this one
func best() -> float:
	if heaven: return float(prefs.times.get(_race_of(), 0.0)) if from == 0 else -1.0
	if court: var v = prefs.times.get(_race_of(), 0.0); return -1.0 if from not in [0, w.hall()] else float(v) if v is float or v is int else 0.0
	return prefs.best if from == 0 else prefs.best_b if from == w.hall() else -1.0      # from the middle of the way: no record
## behind the title the game shows itself: he fights the beast
func attract() -> void:
	mode = "title"; score = [0, 0]
	if RACE: stage_race(Tracks.KIND[randi() % Tracks.KIND.size()], "hard", false); demo = Runner.new(); demo.setup(w, pl, 9, 0.05, 0.0, 0.8); race.t = 0.0
	else:
		if not STAMPEDE and wear != "iron" and not args.has("--off=sky"):      # since 6.0 the box shows the sky: he rides the whale
			var top := "sky" if args.has("--off=fleet") else "fleet" if args.has("--off=duel") else "duel"      # the box shows the newest: 7.0 the fleet, 8.0 the duel
			if kind != top: stage_sky(top)
			_place_sky(0); heaven.poster(); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want(); if menu.screen == "": menu.open("title", false)
			return
		if kind != "beast": stage_beast()
		_place_him(w.hall()); if court: boss.pose(0.0); pl.p.x = boss.mid + 2.2; pl.prev = pl.p; pl.face = -1.0; weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want(); if menu.screen == "": menu.open("title", false)
		if court: return
		boss.x = 207.4; boss.px = boss.x; pl.p.x = 202.9; pl.prev = pl.p; weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); cp = _want()      # the picture on the box: he, and what waits for him
	if menu.screen == "": menu.open("title", false)
func fade(c: Callable) -> void: after = c
func solo(lv: String, lesson: bool) -> void: leave_room(); score = [0, 0]; round_ = 0; prefs.level = lv; close_k = lesson; menu.close(); fade(func(): _round(-1 if lesson else pick(), lv))
func pick() -> int:
	if bag.is_empty(): bag = (Tracks.KIND if round_ == 0 else Tracks.ALL).duplicate(); bag.shuffle()
	return bag.pop_back()
func _round(track: int, lv: String) -> void: stage_race(track, lv, false); mode = "play"; sfx.start()
func _race_of() -> String: return race_of(kind, 0, soft) if heaven else race_of("long" if from == 0 else "hall", boss.grade, soft)
static func race_of(place_: String, grade: int, ease_: int) -> String: return place_ + str(grade) + ["c", "", "f"][ease_]      # each of the three has its own times
func _ease_on() -> void: var own: bool = court != null or heaven != null; w.ease = clampi(prefs.ease, 0, 2) if own else 1; soft = w.ease; pl.most = MOST[w.ease] if own else T.HEARTS
## changed in the middle of it: from now on; the time counts for the gentler one
func ease_to(k: int) -> void:
	prefs.ease = k; prefs.write(); if court == null and heaven == null: return
	var was: int = pl.most; w.ease = k; soft = mini(soft, k) if mode == "play" else k; pl.most = MOST[k]; pl.hearts = clampi(pl.hearts + maxi(0, pl.most - was), 1, pl.most)
const HALL := -1
## cut_: his ropes that are cut in this run. GO ON takes them from prefs.cords, which always belongs to the place in prefs.far; from the start and STRAIGHT TO THE KING none is cut
var cut_ := 0
const SPAR := 4      # the place before THE STORM: the landing and the lane (16.0)
## --bare: no numbers, no names of blows, no particles, no lights of a hit. What is left is what the bodies say
func bare() -> void: bits.visible = false; hud.quiet = true
func beast_now(at := 0) -> void: from = at; cut_ = prefs.cords if at > 0 else 0; leave_room(); menu.close(); fade(_beast_again)
func _beast_again() -> void:
	if kind != "beast": stage_beast()
	if from == HALL: from = w.hall() - int(not prefs.lesson and not STAMPEDE)      # whoever has never seen one of his puppets meets two of them first
	begin_beast()
func _place_him(at: int) -> void:
	clock = 0; pl.deaths = 0; pl.falls = 0; pl.sad = {}; intro = 0.0; lead = 0.0; pl.check = at; chain = 0; seen = {}; used = {}; hurts = 0; tally.clear(); eased = pl.numb; lost = ""; stop = 0; slow = 1.0; mag = 1.0; arena_k = 0; if court: boss.grade = clampi(int(_arg("--grade=", str(prefs.grade))), 0, 2); earned = 0; weaver.crown(prefs.crowns)
	if art and art.cine and art.cine.has_method("fresh"): art.cine.fresh()
	step_pop = {}; steps_t = 0.0; run_t = 0.0; for q in STEPS: if prefs.known.get(q[0], 0) > 0: step_pop[q[0]] = 9.0
	if step_pop.size() == STEPS.size(): steps_t = 9.0
	w.stays.mask(cut_); if at == SPAR: for s in w.stays.list: if s.cut and absf(s.x - w.stays.LANDING[0]) < 1.0: s.cut = false; s.won = true      # the landing is there to be tried again: his rope hangs there, and still counts as cut
	guide.calm = 1.0
	_ease_on(); if pups: pups.clear(); w.puppets.build(not prefs.lesson)
	boss.reset(); marks.clear(); beast.torn = 0; place.act = 0; for s in w.solids: if s.kind == "gate": s.on = true
	w.again(at); pl.spawn(w.checks[at]); rest = pl.p.y; weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); weaver.near = 0.0; hud.fresh(); cp = _want(); w.events.clear()
func begin_beast() -> void:
	mode = "play"; _place_him(from); sfx.start(); intro = INTRO if from == 0 and (not auto or args.has("--intro")) else 0.0
	if court and auto and int(_arg("--phase=", "0")) > 0: boss.skip(int(_arg("--phase=", "0")))      # pictures of the later parts of the fight
	if intro > 0: place.road.seen_t = 1.3; cp = _open()
	else: sfx.play("go", -4)
## the first seconds: he stands on a roof, the beast goes over the far bridge, and one knows what this is about. Any press ends it
const INTRO := 5.2
func _open() -> Vector3:
	if heaven: return heaven.open_eye()
	var u := 1.0 - intro / INTRO; var a := Vector3(pl.p.x + 2.6, pl.p.y + 2.6, 17.0); var b := Vector3(pl.p.x + 5.0, pl.p.y + 5.6, 30.0); return a.lerp(b, smoothstep(0.16, 0.50, u))
func _intro(real: float) -> void:
	if heaven: heaven.intro(real); return
	var was := intro; intro = maxf(0.0, intro - real); var at := func(s: float) -> bool: return was > INTRO - s and intro <= INTRO - s
	if at.call(1.35): sfx.play("roar", -5, 0.85); shake(0.45); sfx.play("chain" if court else "charge", -14, 0.7)
	if at.call(1.7): hud.say("THE KING IS AWAKE" if court else "IT IS AWAKE", Color("E88A42"))
	if at.call(3.4): hud.say("CUT HIS 10 ROPES" if court else "BRING IT DOWN", Color("F2EBDD"))
	if intro <= 0: sfx.play("go", -4)
func skip() -> bool:
	if intro <= 0: return false
	if heaven: intro = 0.0; hud.word_t = 9.0; hud.tale(""); heaven.done(); sfx.play("glint", -4); return true
	intro = 0.0; hud.word_t = 9.0; place.road.seen_t = -1.0; sfx.play("go", -4); return true
func match_over() -> bool: return score.max() >= NEED or close_k
func online() -> bool: return room != null and met
## since 5.0 the whole game is painted one way (paint+). The drawings of before are only for comparing: --art=iron|paper|shadow|comic|paint|cinematic
const ARTS := ["IRON", "PAPER", "SHADOW", "COMIC", "PAINT", "CINEMATIC", "PAINT+"]; var wear := "paint+"
func relook(name_: String) -> void:
	wear = name_.to_lower(); if heaven: return
	if kind != "beast": return
	if mode == "play": var at: int = pl.check; from = at; stage_beast(); _place_him(at); paused = true
	else: stage_beast(); attract()
func restart() -> void:
	menu.close()
	if heaven: sky_now(from)
	elif kind == "beast": beast_now(from)
	else: solo(prefs.level if not close_k else "easy", close_k)
## PRACTICE: he can be hit but not lost. Such a fight leaves no best time, and the end says so
var eased := false; var state_at := 0.0      # --state=20 : says where everybody is at that second of the fight and goes (tests/fps.sh)
func practice(on: bool) -> void: pl.numb = on; if on: eased = true; pl.hearts = pl.most
func leave() -> void:
	if kind == "beast" and mode == "play": keep_tally()
	if heaven and mode == "play": prefs.write()
	leave_room(); menu.close(); menu.open("title", false); fade(attract)
func pause() -> void:
	if mode != "play" or menu.screen != "": return
	_let_all_go(); paused = not online(); menu.open("pause", false); sfx.play("ui", -8)
func resume() -> void: menu.close(); paused = false; pressed.clear()
func _let_all_go() -> void: pressed.clear(); latch.clear(); hud.let_go(); Input.flush_buffered_events()
func _notification(n: int) -> void:
	if n in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT] and hud and shot_dir == "" and not test_bot: _let_all_go(); sfx.hush(true); pause()
	if n in [NOTIFICATION_APPLICATION_FOCUS_IN, NOTIFICATION_APPLICATION_RESUMED, NOTIFICATION_WM_WINDOW_FOCUS_IN] and hud: sfx.hush(false)
	if n == NOTIFICATION_WM_GO_BACK_REQUEST and hud: _esc()
func _esc() -> void:
	if menu.screen == "title":
		if OS.has_feature("mobile"): get_tree().quit()
	elif menu.screen != "": menu.go_back()
	else: pause()

# ------------------------------------------------------------------ a friend
func link() -> String:
	if not OS.has_feature("web") or room == null: return ""
	var l := str(JavaScriptBridge.eval("location.protocol.startsWith('http') ? location.origin + location.pathname : ''", true)); return l + "?room=" + room.code if l.begins_with("http") else ""
func open_room(c: String) -> void: leave_room(); room = Room.new(); room.open(true, c if c != "" else Room.new_code(), only_net); met = false; score = [0, 0]; menu.open("room"); if OS.has_feature("web"): JavaScriptBridge.eval("window.threadbreakRoom='%s'" % room.code, true)
func join_room(c: String) -> void: leave_room(); room = Room.new(); room.open(false, c, only_net); met = false; score = [0, 0]; if menu.screen != "join": menu.typed = c; menu.open("join")
func leave_room() -> void:
	if room: room.close()
	room = null; met = false; load_wait = false; asked = false; his = false; close_k = false
func _start_round() -> void:      # only the host calls
	round_ += 1; var tr := pick(); room.say({"k": "load", "track": tr, "n": round_, "a": score[0], "b": score[1]}); _load(tr)
func _load(tr: int) -> void: asked = false; his = false; load_wait = true; is_built = false; wait_t = 0; menu.close(); fade(func(): stage_race(tr, "", true); race.hold = true; mode = "play"; sfx.start(); is_built = true)
func _online(dt: float) -> void:
	room.tick(dt); var box := room.inbox; room.inbox = []
	for d in box:
		match d.k:
			"met":
				met = true; sfx.play("gold", -4); if room.host: score = [0, 0]; round_ = 0; seen["built"] = -1; _start_round()
			"load": if not room.host and d.get("track") is float and int(d.track) in Tracks.ALL: round_ = int(d.get("n", 1)); score = [int(d.get("b", 0)), int(d.get("a", 0))]; _load(int(d.track))
			"built": seen["built"] = int(d.get("n", 0))
			"go": if d.get("t") is float: _go_at(d.t)
			"tug": if race: race.tug(0)
			"gate": if race and d.get("i") is float: var i := int(d.i); if i >= 0 and i < w.solids.size() and w.solids[i].kind == "gate" and w.solids[i].on: w.solids[i].on = false; race.lanes[1].w.solids[i].on = false; w.emit("smash", {"s": w.solids[i], "p": race.lanes[1].pl.p, "v": Vector2(14, 0), "far": true})
			"done": if race and d.get("n") == float(round_) and d.get("t") is float: race.arrive(1, maxf(1.0, d.t))
			"end": if not room.host and race and d.get("n") == float(round_): _result(1 - int(d.get("win", 0)))
			"more": his = true
	for b in room.states: if friend and race: friend.hear(b, race.t)
	room.states.clear()
	if room.state == "over":
		gone_why = room.why; var was := met; leave_room(); if was: mode = "over"; paused = true
		menu.open("gone", false); return
	if load_wait: wait_t += dt
	if is_built and not room.host and (room.samples.size() >= 5 or wait_t > 4.0): is_built = false; room.say({"k": "built", "n": round_})      # first the clocks agree, then the count
	if room.host and load_wait and is_built and race and race.hold and seen.get("built", -1) == round_: load_wait = false; var at := room.host_now() + 0.9 + room.rtt; room.say({"k": "go", "t": at}); _go_at(at)
	if load_wait or race == null or race.hold: return
	var wall: float = room.host_now() - go_t - race.COUNT; if race.t > 0.5 and wall > 0.5: race.t = lerpf(race.t, wall, 0.2) if absf(wall - race.t) < 0.5 else wall      # a machine that stood still for a moment has lost that moment: both race against one clock
	send_t -= dt; if send_t <= 0 and mode == "play": send_t = 0.05; room.put(Friend.pack(pl, race.t, pl.a != null and pl.a.foe))
	if race.over and mode == "play" and room.host: var win := race.winner; room.say({"k": "end", "n": round_, "win": win}); _result(win)
	if mode == "over": next_t += dt; if room.host and not match_over() and next_t > 4.0: _start_round()
	if mode == "over" and room.host and match_over() and asked and his: score = [0, 0]; round_ = 0; _start_round()
func _go_at(host_t: float) -> void: load_wait = false; go_t = host_t; if race: race.hold = false; race.t = -race.COUNT - (host_t - room.host_now())
func next() -> void:
	if online():
		if not asked: asked = true; room.say({"k": "more"})
		return
	if match_over(): var lesson := close_k; close_k = false; solo(prefs.level if not lesson else "easy", false)
	else: round_ += 1; menu.close(); var tr := pick(); fade(func(): _round(tr, prefs.level))
func _result(win: int) -> void:
	if mode == "over": return
	mode = "over"; last_win = win; score[win] += 1; next_t = 0; win_t = 0; sfx.play("gold" if win == 0 else "let_go", -2, 1.0 if win == 0 else 0.7)
	if win == 0: for i in 5: bits.ring(pl.p + Vector2(0, i * 0.4), 2.0 + i, Color(1.0, 0.8, 0.4), 0.5 + i * 0.1)
	if close_k: prefs.lesson = true; prefs.write()
	elif not online() and match_over() and win == 0: prefs.wins[prefs.level] = prefs.wins.get(prefs.level, 0) + 1; prefs.write()

# ------------------------------------------------------------------ buttons
func press(k: String) -> void: pressed[k] = true
func _input(e: InputEvent) -> void:
	if curtain > 0.5: return
	if intro > 0 and menu.screen == "" and (e is InputEventKey and e.pressed and not e.echo and e.physical_keycode not in [KEY_ESCAPE, KEY_P] or e is InputEventScreenTouch and e.pressed or e is InputEventMouseButton and e.pressed or e is InputEventJoypadButton and e.pressed): skip()
	if e is InputEventKey: pad = false; hud.touch = false
	if e is InputEventMouseButton and not hud_big(): hud.touch = false
	if e is InputEventKey and e.pressed and not e.echo and e.physical_keycode == KEY_M and menu.screen not in ["join", "keys"]: sfx.muted = not sfx.muted; return
	if menu.screen != "": menu.input(e); return
	if e is InputEventScreenTouch: sfx.start(); hud.finger(e.index, e.position, e.pressed, false)
	elif e is InputEventScreenDrag: hud.finger(e.index, e.position, true, true)
	elif e is InputEventKey and e.pressed and not e.echo:
		sfx.start(); var b := prefs.button(e.physical_keycode)
		if b != "": press(b)
		elif e.physical_keycode in [KEY_ESCAPE, KEY_P]: pause()
		elif e.physical_keycode == KEY_R and kind != "race": pl.die("again")
		elif dbg: dbg.key(e.physical_keycode)
	elif e is InputEventMouseButton and e.pressed and not hud.touch:
		sfx.start()
		if e.button_index == MOUSE_BUTTON_RIGHT or kind == "race" and e.button_index == MOUSE_BUTTON_LEFT: press("thread")
		elif e.button_index == MOUSE_BUTTON_LEFT: press("hit")
	elif e is InputEventJoypadButton and e.pressed:
		pad = true; hud.touch = false; sfx.start()
		match e.button_index:
			JOY_BUTTON_A: press("jump")
			JOY_BUTTON_X: press("hit")
			JOY_BUTTON_B: press("dash")
			JOY_BUTTON_START: pause()
			JOY_BUTTON_RIGHT_SHOULDER: press("thread")
			JOY_BUTTON_LEFT_SHOULDER: press("trap" if kind == "beast" else "thread")
			JOY_BUTTON_Y: press("heavy")
	elif e is InputEventJoypadMotion and e.axis == JOY_AXIS_TRIGGER_RIGHT and e.axis_value > 0.4 and not seen.get("r2", false): seen["r2"] = true; pad = true; press("thread")
	elif e is InputEventJoypadMotion and e.axis == JOY_AXIS_TRIGGER_RIGHT and e.axis_value < 0.3: seen["r2"] = false
func _nothing() -> Dictionary: return {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}
## --soak=SEED: somebody without a plan presses everything and never dies. Not one error is allowed (tests/soak.sh)
var soak_: RandomNumberGenerator; var soak_i := {}; var soak_t := 0.0
func _soak() -> Dictionary:
	pl.numb = true; pl.hearts = 4; soak_t -= T.DT; var i := _nothing(); var was: Dictionary = soak_i.duplicate()
	if soak_t <= 0:
		soak_t = soak_.randf_range(0.03, 0.4); var to := signf(boss.x - pl.p.x) if boss and boss.on else 1.0; soak_i = {"x": [-1.0, 0.0, 1.0, to, to][soak_.randi() % 5], "y": [-1.0, 0.0, 0.0, 1.0][soak_.randi() % 4]}
		for k in ["jump", "thread", "dash", "hit"]: soak_i[k] = soak_.randf() < 0.42
	for k in soak_i: i[k] = soak_i[k]
	for k in ["jump", "thread", "dash", "hit"]: i[k + "_p"] = i.get(k, false) and not was.get(k, false)
	return i
func _buttons() -> Dictionary:
	if intro > 0: return _nothing()
	if args.has("--walk"): var o := _nothing(); o.x = 1.0; var q := fmod(clock, 1.7); o.jump = q < 0.2; o.jump_p = o.jump and not walk_j; walk_j = o.jump; return o      # somebody who runs and jumps without looking: what happens to him?
	if args.has("--rail"):      # only for pictures: a thread from the platform to a ring, he lands on it and draws it
		var o := _nothing(); if w.ties.lines.is_empty() and clock < 0.5: w.ties.take(w.ties.peg(176.5, 10.9)); w.ties.tie(w.anchors.filter(func(q): return absf(q.p.x - 187.5) < 0.1)[0]); pl.p = Vector2(182.6, 16.0); pl.v = Vector2.ZERO; boss.x = 200
		o.y = -1.0 if clock > 0.25 and clock < 1.2 else 0.0; o.x = 0.0; o.jump_p = clock > 1.2 and clock < 1.22; o.jump = clock > 1.2 and clock < 1.5; return o
	if soak_: return _soak()
	if heaven and auto and not idle: return heaven.buttons()
	if kind == "beast" and (auto or mode == "title"): return _nothing() if idle and boss.on else pilot.input(T.DT)
	if demo: return demo.input(T.DT) if race.t >= 0 and not idle else _nothing()
	if menu.screen != "" or mode != "play" or intro > 0: pressed.clear(); return _nothing()
	var k := func(a: Array) -> bool: return a.any(func(q): return Input.is_physical_key_pressed(q))
	var x := float(k.call([KEY_D, KEY_RIGHT])) - float(k.call([KEY_A, KEY_LEFT])); var y := float(k.call([KEY_W, KEY_UP])) - float(k.call([KEY_S, KEY_DOWN]))
	var j := Vector2(Input.get_joy_axis(0, JOY_AXIS_LEFT_X), -Input.get_joy_axis(0, JOY_AXIS_LEFT_Y)); var dz: float = prefs.STICK[prefs.stick]; if j.length() > dz: j = j.normalized() * clampf((j.length() - dz) / (0.95 - dz), 0, 1); x = j.x; y = j.y
	if hud.stick_f >= 0: x = hud.stick.x; y = hud.stick.y
	var mouse: bool = not hud.touch and (Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) or kind == "race" and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT))
	var i := {"x": x, "y": y, "jump": prefs.held("jump") or hud.down.get("jump", false) or Input.is_joy_button_pressed(0, JOY_BUTTON_A), "thread": prefs.held("thread") or hud.down.get("thread", false) or mouse or Input.get_joy_axis(0, JOY_AXIS_TRIGGER_RIGHT) > 0.35 or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER) or kind == "race" and Input.is_joy_button_pressed(0, JOY_BUTTON_LEFT_SHOULDER), "hit": prefs.held("hit") or hud.down.get("hit", false) or Input.is_joy_button_pressed(0, JOY_BUTTON_X) or not hud.touch and kind != "race" and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)}
	var aj := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), -Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)); if aj.length() > 0.4: i.aim_x = aj.x; i.aim_y = aj.y      # the right stick points out a ring: nobody has to use it
	if prefs.drag and hud.aiming(): i.aim_x = hud.pull.x; i.aim_y = hud.pull.y
	for q in ["jump", "thread", "dash", "hit", "heavy", "trap"]: i[q + "_p"] = pressed.get(q, false)
	if i.thread_p: i.thread = true
	pressed.clear(); return latch.pass_on(i, pl.a != null or pl.wv.q != null, T.DT) if prefs.tap or prefs.drag and hud.touch else i

# ------------------------------------------------------------------ time
func _process(real: float) -> void:
	_ease(real); var net_dt := minf(real, 1.0); var most := 0.3 if online() else 0.05; real = minf(real, most); started += minf(real, 0.05); if shot_dir != "" or perf > 0: real = 1.0 / 60.0; net_dt = real
	frames += 1
	if after.is_valid():
		curtain = minf(1, curtain + real * 7.0); if curtain >= 1: var c := after; after = Callable(); c.call(); real = 0.0
	elif warm_n > 0: warm_n -= 1; curtain = 1.0; _all_back()
	else: curtain = maxf(0, curtain - real * 4.0)
	if room: _online(net_dt)
	if place == null: return
	if state_at > 0 and clock >= state_at: print("state at %.2f s of the clock: he %.2f %.2f  beast %.2f life %.1f balance %.1f  hearts %d  flow %d" % [clock, pl.p.x, pl.p.y, boss.x, boss.hp, boss.stg, pl.hearts, pl.flow]); get_tree().quit(); set_process(false); return
	var dt := real
	if paused: dt = 0.0
	else: _brief(real)
	if stop > 0 and not paused: stop -= real; dt = 0.0
	slow = move_toward(slow, 1.0, real * 0.9) if prefs.zooms else 1.0; if warm_n <= 0 or online(): acc += dt * slow * (guide.calm if prefs.zooms else 1.0)
	if dbg: dbg.hold(); if dbg.crawl: acc *= 0.25 if acc < T.DT * 3 else 1.0
	while acc >= T.DT and stop <= 0 and place: acc -= T.DT; _step()
	var f := clampf(acc / T.DT, 0, 1); _show(minf(real, 0.05), minf(dt, 0.05) * slow, f)
	if shot_dir != "": _shoot()
	if perf > 0:
		if watch: watch.look()
		_measure()
	if test_bot: log_t += net_dt; if log_t > 1.0: log_t = 0; say_state()
func _step() -> void:
	if kind == "race": _step_race(); return
	if heaven: _step_sky(); return
	if mode == "title": _poster(); return
	if mode != "win" or boss.t < 0.1: pl.tick(_buttons(), T.DT)
	else: pl.tick(_nothing(), T.DT)
	boss.tick(T.DT); w.tick(T.DT); if court: court.tick(T.DT)
	if mode == "play": tally.tick(T.DT, pl, boss)
	clank_t = maxf(0, clank_t - T.DT)
	if mode == "play": if not pl.dead and intro <= 0: clock += T.DT
	if pl.ground: for k in w.checks.size(): if pl.p.x > w.checks[k].x and k > pl.check: _lamp(k); pl.check = k; prefs.reach(k, cut_); lost = ""; if w.j and k in [9, 11, 12] and pl.p.x < 110: _learn({9: "signal", 11: "press", 12: "wheel"}[k])
	if pl.dead and pl.dead_t > T.RETRY and mode != "title": _again()
	var ev := w.events; w.events = []; if not ev.is_empty(): heard = (heard if heard.size() < 64 else []) + ev; for e in ev: _event(e)
	if mode == "play": for q in [["stagger", "saw_fall"], ["crash", "saw_wall"], ["tell_over", "saw_over"]]: if boss.st == q[0] and boss.t > 0.9 and boss.t < 0.9 + T.DT: _learn(q[1])
	hint = ""; if mode == "title" and (boss.st == "die" and boss.t > 1.2 or pl.dead or pl.check < w.hall()) and not after.is_valid(): fade(attract)
	if mode == "play":
		for h in w.hints: if (not prefs.lesson or h[2] in NEW) and pl.p.x > h[0] and pl.p.x < h[1] and not (h[2] == "boss") and pl.p.x < w.ARENA.position.x - 2 and prefs.known.get(h[2], 0) < NEED_OF.get(h[2], 9): hint = h[2]
		_first_steps(); if court and not boss.on: var small := _small(); if small != "": hint = small
		var bar := coming(); if bar == "now" and bar_was != "now": sfx.play("ui", -6, 1.7)
		bar_was = bar
		if bar == "hand": hint = "hand" if prefs.known.get("hand", 0) < 3 else ""
		elif bar != "" and prefs.known.get("signal", 0) < 2: hint = bar
		for h in w.hints: if h[2] in ["press", "wheel"] and prefs.known.get(h[2], 0) < 2: if pl.p.x > h[0] and pl.p.x < h[1]: hint = h[2]
		if not boss.on and back_t > 0: back_t -= T.DT; if back_t < 3.4 and lost in ["signal_low", "signal_high", "press", "climb", "slam", "puppet", "drop", "needle", "jaw", "swat", "twirl", "point", "pin", "club", "ball", "keg"]: hint = "lost_" + lost
		if boss.on: hint = "" if hud.word_t < 1.0 else _teach()
		guide.look(T.DT)
		burn_t = burn_t + T.DT if boss.phase == 2 else 0.0
func _step_sky() -> void:
	if mode == "title": heaven.poster(); return
	pl.tick(_buttons() if mode == "play" else _nothing(), T.DT); w.tick(T.DT); var ev := w.events; w.events = []; for e in ev: _event(e)
	if mode != "play": return
	if not pl.dead and intro <= 0: clock += T.DT
	for k in w.checks.size(): if k > pl.check and heaven.can_reach(k): pl.check = k; heaven.reach(k); prefs.write(); lost = ""
	if pl.dead and pl.dead_t > T.RETRY: _again()
	_first_steps(); hint = heaven.hint() if intro <= 0 else ""; guide.look(T.DT)
const NEW := ["cart", "relay", "wrist", "rail", "shield", "drum", "pad", "climb", "kick", "sail"]      # what came with 3.3: said to those who have beaten him before, too
const NEED_OF := {"pad": 2, "climb": 1, "kick": 4, "sail": 1, "cart": 1, "relay": 1, "wrist": 2, "rail": 1, "shield": 1, "drum": 1, "move": 1, "jump": 2, "thread": 2, "again": 1}      # so often, then the hint is gone: it never says what he can do
## which of the first steps he has done: a small sound for each, nothing to read (since 5.1 the ropes stand on top, view/guide.gd says what to do)
func steps() -> Array: return [] if prefs.lesson or court == null or auto and not args.has("--steps") else STEPS
func _first_steps() -> void:
	run_t = run_t + T.DT if pl.ground and absf(pl.v.x) > 5.0 else 0.0; if run_t > 0.5 and prefs.known.get("move", 0) < 1: _learn("move")
	if steps().is_empty(): return
	for q in STEPS: if prefs.known.get(q[0], 0) > 0 and not step_pop.has(q[0]): step_pop[q[0]] = 0.0; if intro <= 0 and steps_t <= 0: sfx.play("knot", -7, 0.9 + 0.08 * step_pop.size()); if step_pop.size() == STEPS.size(): steps_t = 0.01
	for k in step_pop: step_pop[k] += T.DT
	if steps_t > 0: steps_t += T.DT
## what the small puppets ask for, at the moment they ask for it, two or three times and never again
func _small() -> String:
	var k := prefs.known; var near = null; for q in w.puppets.alive(): if q.st != "come" and absf(q.p.y - pl.p.y) < 8 and absf(q.p.x - pl.p.x) < 9 and (near == null or absf(q.p.x - pl.p.x) < absf(near.p.x - pl.p.x) or q.st in ["tell", "fall"]): near = q
	var rope: String = _on_rope(k) if pl.wv.on() and w.has("hold") else ""; if rope != "": return rope
	var big = w.strong.q if w.strong else null
	if big:      # the strong ones: what is coming, two times each, and always when they kneel
		if big.st == "open" and pl.wv.q != big: return "s_open"
		if pl.wv.q == big: return "s_held"
		if w.strong.coming(pl)[0] < 1.0 and k.get("s_star", 0) < 3: return "s_star"
		if big.st == "tell" and big.t > 0.3 and k.get("s_" + w.strong.move, 0) < 2 and w.strong.move in ["smash", "ram", "leap", "pins"]: return "s_red" if w.strong.move == "leap" else "s_jump"
	if pl.wv.on() and pl.wv.tossed and pl.wv.driver() and k.get("driver", 0) < 2: return "s_drive"
	if pl.wv.q and not pl.wv.reeling and pl.wv.t > 0.5 and k.get("clash", 0) < 2 and pl.wv._in_front(pl.wv.way): return "s_clash"
	if near == null or near.ripe > 0.0: return ""
	if near.kind == "drop" and near.st in ["tell", "fall"] and k.get("pup_red", 0) < 2: return "p_red"
	if w.puppets.coming(pl)[0] < 1.0 and k.get("pup", 0) > 0 and k.get("guard", 0) < 2: return "p_star"
	if pl.wv.on():      # the living thread, one thing after the other
		if pl.wv.q: return "v_weak" if k.get("taken", 0) < 2 and pl.wv.q.hp <= float(w.puppets.life(pl.wv.q.kind)) * pl.wv.W.weak and pl.wv.mate == null else "v_held" if k.get("hurl", 0) < 3 or k.get("slam", 0) < 1 else ""
		if pl.wv.ripe() and k.get("draw", 0) < 2: return "v_draw"
		if pl.prey and k.get("pup", 0) >= 2 and k.get("snare", 0) < 3: return "v_take"
	if boss.on and k.get("bowl", 0) < 1: return "p_king"
	if k.get("pup", 0) < 2 and near.kind == "sword" and (pl.ground or not pl.air.on()): return "p_hit"
	if k.get("pup", 0) >= 2 and k.get("pup_string", 0) < 1 and pl.p.y > near.p.y + 0.6: return "p_string"
	if pl.wv.on() and pl.ground and near.kind == "sword" and near.st in ["wait", "rest"] and k.get("snare", 0) >= 3 and absf(near.p.x - pl.p.x) > 2.5:
		if k.get("drive", 0) < 2: return "v_run"
		if k.get("draw", 0) < 2: return "v_sew"
	return ""
## 14.0: who hangs there limp, the nearest
func limp_one():
	var best = null; for q in w.puppets.list: if q.ripe > 0.35 and q.up() and q.st in ["ripe", "hurt", "down"] and absf(q.p.x - pl.p.x) < 12.0 and absf(q.p.y - pl.p.y) < 8.0 and (best == null or absf(q.p.x - pl.p.x) < absf(best.p.x - pl.p.x)): best = q
	return best
## what the rope can do right now: said a few times each, and never what he already does by himself. Limp ones are always worth a word until he has it
func _on_rope(k: Dictionary) -> String:
	var ro = pl.wv.rope; var new := func(q: String, n: int) -> bool: return k.get(q, 0) < n
	if ro.ball: return "r_fly" if new.call("ball", 3) and ro.ball_t > 0.35 else ""
	if pl.a and pl.a.kind == "ring" and w.puppets.alive().size() > 0:
		if new.call("bungee", 2) and ro.room() and w.puppets.alive().any(func(q): return absf(q.p.x - pl.p.x) < 3.0 and q.p.y < pl.p.y - 1.0): return "r_bell"
		return ""
	if pl.wv.q: return "r_up" if new.call("strung", 2) and not new.call("hurl", 2) and pl.wv.t > 0.25 and pl.wv.q.kind != "disc" and pl.wv.q.knots == 0 and ro.ring_for(Vector2(0, 1)) != null else ""
	if new.call("limp", 5) and pl.air.lifted == null and pl.ground and limp_one() != null: return "r_limp"
	if new.call("torn", 2) and pl.prey and pl.prey.kind == "shield": return "r_tear"
	if pl.ground and new.call("hook", 2): var q = w.puppets.alive().filter(func(z): return z.kind == "acro" and absf(z.p.x - pl.p.x) < 9.0); if q.size() > 0 and w.puppets.alive().size() == 1: return "r_acro"
	return ""
## a lamp on the way goes on: from here he starts again
func _lamp(k: int) -> void:
	if place.road and k < w.hall(): sfx.play("glint", -10, 1.2); bits.ring(w.checks[k] + Vector2(0, 2.3), 1.1, Color("FFD29A"), 0.35, 0.05)
## the next signal on the train: "low", "high" or nothing
const NOW := 0.55      # who presses a quarter of a second after the word is over the bar when it comes
func coming() -> String:
	if w.j == null or not w.j.riding() or pl.dead: return ""
	var near := 1.25; var k := ""
	for q in w.j.arms(): var s: float = (q[0].position.x - pl.p.x) / maxf(4.0, w.j.V * maxf(0.3, w.j.fast()) + pl.v.x); if s > -0.05 and s < near: near = s; k = q[1]
	if k == "low" and near < NOW: return "now"
	if w.j.slam.size() and w.j.slam.st == "tell" and absf(pl.p.x - w.j.slam.x) < w.j.SLAM.half + 2.5: return "hand"      # his hand is nearer than the next bar
	return k
## one thing at a time, when it can be used, and never again once he has done it twice
func _choose() -> bool: return w.has("finish") and ["fin_power", "fin_extract", "fin_momentum"].any(func(q): return prefs.known.get(q, 0) < 3)      # the three ways to end a fall: said until he has done each of them
func _teach() -> String:
	if court: return court.teach()
	var k := prefs.known; var new := func(q: String, n := 2) -> bool: return k.get(q, 0) < n
	if lost != "" and boss.fight_t < 5.0 and boss.st != "roar": return "lost_" + lost
	if boss.phase == 2 and burn_t < 4.0: return "burn"
	if pl.counter_t > 0 and new.call("counter"): return "counter"
	if boss.st == "stagger" and not boss.fin and _choose() and (boss.falls > 1 or not new.call("saw_fall", 1)): return "last"
	if boss.st == "stagger" and new.call("saw_fall"): return "fall"
	if pl.free_t > 0 and pl.free_t < 6.5 and new.call("break_"): return "unbound"
	if boss.st == "tell_over" and new.call("choke", 1) and new.call("saw_over", 3): return "over"
	if boss.st == "crash" and boss.phase == 0 and new.call("saw_wall"): return "wall"
	if boss.st in ["tell_gore", "tell_tail", "charge"] and new.call("guard") and Signs.coming(boss, pl)[0] < 1.0 and pl.a == null: return "parry"
	if (boss.st == "tell_bolt" or not boss.bolts.is_empty()) and new.call("bolt"): return "bolt"
	if clank_t > 0 and new.call("heavy"): return "clank"
	if new.call("part_hint", 2) and not boss.parts.loose().is_empty() and boss.st in ["think", "rest", "reel"]: return "part"
	if boss.fight_t < 6 and boss.hp > boss.HP * 0.97: return "boss"
	if pl.fling > 0 and new.call("sling"): return "stone"
	if pl.a and pl.a.boss and new.call("grapple"): return "horn"
	if boss.fight_t > 14 and not pl.ground and pl.a == null and new.call("bounce") and absf(pl.p.x - boss.x) < 2.5 and pl.p.y > boss.y + boss.H + 0.5: return "down"
	if w.ties.carry and new.call("tie"): return "other"
	if pl.line and new.call("spring", 1): return "stand"
	if boss.st in ["tell_charge", "charge"] and boss.fight_t > 18 and new.call("steal", 1) and absf(pl.p.x - boss.x) > 4: return "steal"
	if boss.fight_t > 12 and new.call("iron", 1) and not pl.ground and w.ties.things.any(func(q): return q.hang and q.p.distance_to(pl.p) < 4.5): return "iron"
	if boss.fight_t > 34 and pl.a and not pl.a.boss and new.call("tie", 1) and w.ties.lines.is_empty(): return "leave"
	if boss.fight_t > 22 and pl.ground and pl.trap_cd <= 0 and new.call("trap", 1) and absf(pl.p.x - boss.x) > 7: return "trap"
	if w.has("gear") and w.gear.st == "slow" and boss.fight_t > 28 and new.call("gear", 1) and pl.ground and w.gear.pads.any(func(q): return absf(pl.p.x - (q.x0 + q.x1) / 2) < 4.0): return "gear"
	if w.has("gear") and w.gear.st == "fast" and new.call("lift", 1) and w.gear.t > 5.0: return "lift"
	return ""
## the title stands still like a picture on a box: the beast breathes, lifts its head and roars now and then. No rules run
func _poster() -> void:
	if court: pl.tick(_nothing(), T.DT); w.tick(T.DT); w.events.clear(); boss.pose(T.DT); return
	pl.tick(_nothing(), T.DT); w.tick(T.DT); w.events.clear(); boss.t += T.DT
	if boss.st == "roar" and boss.t > 1.1: boss.st = "think"; boss.t = 0.0
	elif boss.st != "roar" and boss.t > 6.5: boss.st = "roar"; boss.t = 0.0; bits.sparks(Vector2(boss.x - 3.2, boss.y + 2.6), Vector2(-1, 0.3), 12, 10); place.struck(0.6, boss.x); for q in 4: _smoke(1.4)
func _again() -> void:
	if heaven: tally.q.tries += 1; w.again(pl.check); pl.spawn(w.checks[pl.check]); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); bits.ring(pl.p, 2.4); if absf(pl.p.x - cp.x) > 30: cp = _want()
	if heaven: return
	var at: Vector2 = w.checks[pl.check]; if boss.on or boss.hp < boss.HP: marks.clear(); boss.reset(boss.phase if boss.hp > 0 else 0); beast.torn = boss.phase; place.act = act_of(boss.phase); boss.rng.seed = 7 + pl.deaths; hud.bar = boss.hp / boss.HP; hud.bar2 = hud.bar
	if pups: pups.clear()
	if strong: strong.clear()
	tally.q.tries += 1; back_t = 4.0; w.again(pl.check); pl.spawn(at); weaver.reset(Vector3(pl.p.x, pl.p.y, 0)); bits.ring(pl.p, 2.4); if absf(at.x - cp.x) > 30: cp = _want()
func _step_race() -> void:
	var g := []; if online(): for s in w.solids: if s.kind == "gate" and s.on: g.append(s)
	var t0 := race.t; if friend: friend.show(race.lanes[1].pl, race.t, pl)
	var i := _buttons(); if race.t < 0 and mode == "play": pl.jbuf = 0      # what is pressed too early in the count is not lost: it is held
	race.tick(i, T.DT); var l0 = race.lanes[0]; var l1 = race.lanes[1]
	if t0 < 0 and mode == "play": var n := ceili(-race.t / 0.8); if n < beep and n > 0 and n <= 3: beep = n; sfx.play("ui", -4, 0.8); hud.say(str(n))
	if t0 < 0 and race.t >= 0: hud.say("GO", Color(1, 0.8, 0.4))
	if mode == "title": if race.over or race.t > 90: fade(attract)
	for s in g: if not s.on: room.say({"k": "gate", "i": s.id})
	var ev: Array = l0.w.events; l0.w.events = []; for e in ev: _race_event(e)
	ev = l1.w.events; l1.w.events = []; for e in ev: _his_event(e)
	if friend: _his_thread()
	if online() and l0.time >= 0 and not told: told = true; room.say({"k": "done", "n": round_, "t": l0.time})
	if race.over and mode == "play" and not online(): _result(race.winner)
	_race_hint()
	if test_bot and mode == "over" and match_over() and not asked and next_t > 1.0: next()
## a hint shows where the thing is needed, and goes for good when he has done it a few times
func _race_hint() -> void:
	hint = ""; if mode != "play" or race.t < 0 or auto: return
	var k := prefs.known
	if race.seed_ < 0:
		for h in w.hints: if pl.p.x > h[0] and pl.p.x < h[1] and k.get(h[2], 0) < 3: hint = h[2]
		return
	if k.get("thread", 0) < 3 and pl.p.x > 12: hint = "thread"
	elif k.get("zip", 0) < 2 and pl.aim and pl.aim.zip: hint = "zip"
	elif k.get("grab", 0) < 2 and race.lanes[0].foe.on: hint = "grab"
	if k.get("break", 0) < 2: for s in w.solids: if s.kind == "gate" and s.on and s.r.position.x > pl.p.x and s.r.position.x - pl.p.x < 9: hint = "break"
const THINGS := ["k_fan", "k_gun", "k_ship", "k_wind"]
func _learn(k: String) -> void:
	if k in THINGS: used[k] = true
	var n: int = prefs.known.get(k, 0); if n < 9 and mode == "play" and not demo: prefs.known[k] = n + 1; if n < 3: prefs.write()
func _race_event(e: Dictionary) -> void:
	if e.type == "finish":
		sfx.play("sling", 0); sfx.play("smash", -8); shake(0.5); bits.flash(e.p, 5); bits.ring(e.p, 5, Color(0.7, 0.97, 1.0), 0.5); hud.say("FIRST!" if race.winner == 0 else "THERE!", Color(1, 0.8, 0.4)); place.end_k = 0.0; return
	if e.type == "go": sfx.play("go", -3); return
	if e.type == "back":
		weaver.reset(Vector3(e.p.x, e.p.y, 0)); bits.ring(e.p, 2.4); if absf(e.p.x - cp.x) > 24: cp = _want()
		return
	if e.type == "grab": sfx.play("catch", -3, 1.2); thread.caught(); _learn("grab"); return
	if e.type == "past":
		sfx.play("sling", -4); hud.say("PAST!", Color(0.7, 1.0, 0.7)); if online(): room.say({"k": "tug"})
		return
	if e.type == "tug": sfx.play("hurt", -8, 1.3); shake(0.35); weaver.squash = 0.3; hud.say("TUGGED", Color(1, 0.6, 0.4)); return
	match e.type:
		"catch": _learn("thread"); if pl.air_time > 0.8: _learn("again")
		"sling": _learn("zip")
		"smash": if not e.has("far"): _learn("break")
		"jump": _learn("jump")
		"die": hud.say("", Color.WHITE)
	_event(e)
	if e.type == "die": trauma = minf(trauma, 0.5)
## what the other one does: smaller, further away, never my camera
func _his_event(e: Dictionary) -> void:
	var p: Vector2 = e.get("p", race.lanes[1].pl.p); var far := absf(p.x - pl.p.x); if far > 26 and e.type != "finish": return
	var q := -10.0 - far * 0.7; var c := Color(0.55, 1.0, 0.6)
	match e.type:
		"jump": sfx.play("jump", q - 6)
		"land": bits.dust(p - Vector2(0, T.HY), 3, 3, 0.5)
		"dash": sfx.play("dash", q - 2); bits.sparks(p, -e.d, 4, 7, c)
		"catch": sfx.play("catch", q); yarn2.caught(); bits.flash(e.a.p, 1.6, c, 0.14)
		"let_go": yarn2.snap(p, _his_a, c); sfx.play("let_go", q - 2)
		"sling": sfx.play("sling", q); bits.ring(p, 1.8, c, 0.3)
		"grab": sfx.play("catch", -2, 1.4); hud.say("CAUGHT!", Color(1, 0.6, 0.4)); yarn2.caught()
		"die": bits.sparks(p, Vector2.ZERO, 14, 11, c)
		"back": rival.reset(Vector3(p.x, p.y, 0)); bits.ring(p, 2.0, c)
		"finish": if race.winner == 1: place.end_k = 0.0; sfx.play("let_go", -2, 0.7); hud.say("TOO LATE", Color(1, 0.6, 0.4))
var _his_a := Vector2.ZERO; var _his_had := false
func _his_thread() -> void:      # over the line there are no events, only where he is: they are seen here
	var q = race.lanes[1].pl; var has: bool = q.a != null
	if has and not _his_had: _his_event({"type": "catch", "p": q.p, "a": q.a})
	if _his_had and not has: _his_event({"type": "let_go", "p": q.p})
	_his_had = has
## how well it was done: being hurt costs most, then time; using few of the blows costs a little
func moves_used() -> int: return used.keys().filter(func(k): return K.NAME.has(k)).size()
## the fight is over, or he leaves it: its numbers stay on this device, the last twenty
func keep_tally() -> void:
	if prefs.off or tally.q.time < 3.0: return
	DirAccess.make_dir_recursive_absolute("user://fights"); var l := Array(DirAccess.get_files_at("user://fights")); l.sort(); while l.size() >= 40: DirAccess.remove_absolute("user://fights/" + l.pop_front())
	var name_ := "user://fights/%d" % int(Time.get_unix_time_from_system()); for q in [[".json", tally.json()], [".csv", tally.csv()]]: var f := FileAccess.open(name_ + q[0], FileAccess.WRITE); if f: f.store_string(q[1]); f.close()
func rank() -> String: var bad := hurts * 1.0 + pl.deaths * 4.0 + pl.falls * 1.0 + maxf(0, clock - (55.0 if from > 0 else 200.0)) / 12.0 + maxf(0, 9 - moves_used()) * 0.5; return "S" if bad < 1.5 else "A" if bad < 4 else "B" if bad < 8 else "C"
## a short shiver of the phone, as long as the blow is heavy. Never two at once
var _buzz_at := 0
func buzz(ms: int) -> void:
	if not prefs.buzz or not hud.touch or auto or mode == "title" or Time.get_ticks_msec() < _buzz_at: return
	_buzz_at = Time.get_ticks_msec() + ms + 45; Input.vibrate_handheld(ms)
## THE SHORT STOP of a hit, in one place: off if he wants none; one after the other within a moment do not add up (a blow into three of them is one stop)
var _still := false; var _rest := 9.0
func _brief(real: float) -> void:
	if stop <= 0: _still = false; _rest += real; return
	if _still: return
	if not prefs.holds or _rest < 0.12 and stop < 0.09: stop = 0.0; return
	_still = true; _rest = 0.0
func shake(k: float, dir := Vector2.ZERO) -> void:
	if k > 0.14: buzz(int(k * 70))
	trauma = minf(1.0, trauma + k); push += dir

func _event(e: Dictionary) -> void:
	if perf: perf_ev.append("%d %s" % [frames, e.type])
	if mode == "title" and e.type not in ["land", "catch", "let_go", "swing", "boss_hit", "crash", "stomp", "boss_die", "phase", "sling"]: return
	if mode == "play" and kind == "beast": tally.take(e)
	var p: Vector2 = e.get("p", pl.p); var feet := pl.p - Vector2(0, T.HY); var tone := Yarn.tone(pl.flow)
	if shot_dir != "": for q in [e.type, e.type + "_" + str(e.get("k", e.get("id", "")) if e.type != "pup_hit" else e.why)]: if q in whens: print("when ", q, " %.2f" % (frames / 60.0)); whens[q] -= 1; shots[frames / 60.0 + float(_arg("--lag=", "0.12"))] = true; if whens[q] <= 0: whens.erase(q)
	if art: art.event(e); if art.cine and art.cine.get("took"): return
	if court and court.event(e): return
	if heaven and heaven.event(e): return
	match e.type:
		"jump": _learn("jump"); sfx.play("jump", -10); weaver.squash = -0.22; bits.dust(feet, 4, 2.0, 0.5)
		"land": if e.speed > 0.12: sfx.play("land", -13 + minf(8, e.speed * 5)); weaver.squash = minf(0.42, 0.14 + e.speed * 0.22); weaver.brace = clampf(e.speed * 0.8, 0, 1); bits.dust(feet, 3 + int(minf(8, e.speed * 6)), 3.5, 0.6); if e.speed > 0.8: marks.debris(feet, 3, 4.0, Color(0.16, 0.17, 0.18), 0.0, Vector2.ZERO, 0.12); for sx in [-1, 1]: bits.dust(feet, 4, 0.5, 0.7); for q in 3: P_kick(feet, sx)
		"dash": _learn("dash"); sfx.play("dash", -7); bits.ring(p, 1.1, Color(0.6, 0.9, 1.0), 0.18); bits.sparks(p, -e.d, 5, 7, Color(0.6, 0.9, 1.0)); push += -e.d * 0.12
		"catch":
			if e.a.kind == "relay": _learn("relay")
			_learn("again" if pl.air_time > 0.8 and prefs.known.get("thread", 0) > 1 else "thread"); buzz(9); sfx.play("catch", -5); thread.caught(); bits.ring(e.a.p, 1.5, Color(0.39, 0.96, 1.0), 0.22, 0.07); bits.sparks(e.a.p, Vector2.ZERO, 6, 6, Color(0.6, 0.95, 1.0))
		"let_go":
			if pl.v.y > 1.0: _learn("let")
			thread.snap(p, _last_a, tone); _let_off(e, p)
		"zip": sfx.play("zip", -5); thread.shake = 1.0
		"sling": sfx.play("sling", -9 + 6 * pl.pull, 1.25 - 0.25 * pl.pull); fling_t = 0.45; var dv := pl.v.normalized(); bits.ring(p, 1.8, Color("FFD35C"), 0.24, 0.07); bits.sparks(p, -dv, 14, 13); shake(0.22, dv * 0.2); for q in 5: bits.put("spark", p + Vector2(-dv.y, dv.x) * (q - 2) * 0.55 - dv * randf(), dv * 9, 0.22, 0.05, Color(0.5, 0.62, 0.66), 0, 3)
		"swing": _swung(e, p, tone)
		"stay":      # one of his ropes on the way: it goes up and takes him along
			cut_ = w.stays.mask_of(); if pl.check >= prefs.far: prefs.cords = cut_; if not auto: prefs.write()
			_learn("rope"); stop = maxf(stop, 0.07); slow = 0.38; sfx.play("snap", -1, 0.7); sfx.play("unbound", -8, 0.9); sfx.play("sling", -5, 0.85); sfx.play("creak", -9, 0.7); shake(0.55, Vector2(0.1, 0.45)); bits.ring(p, 3.2, Color("FFD35C"), 0.35, 0.12); bits.flash(p, 3.6, Color(1, 0.9, 0.7)); marks.light(p, Color(1.0, 0.85, 0.6), 5.0, 0.4); buzz(28)
			for q in 18: bits.put("spark", p + Vector2(0, randf() * 2.0 - 1.0), Vector2.from_angle(randf() * TAU) * (3 + randf() * 10), 0.7 + randf() * 0.4, 0.11, Color(0.95, 0.70, 0.30), 16, 1, 0.3)
			hud.rope(e.i); hud.say("%d OF 10" % e.n if e.n > 1 else "ONE ROPE DOWN", Color("FFD35C"))
		"smash": sfx.play("smash", -3); var c: Vector2 = e.s.r.get_center(); for i in 5: bits.bits(Vector2(c.x, e.p.y + (i - 2) * 0.8), 6, 12); bits.dust(Vector2(c.x, e.p.y), 12, 5, 1.6); bits.flash(e.p, 3.5); marks.debris(e.p, 14, 11, Color(0.22, 0.13, 0.09), 0.25, e.v.normalized(), 0.42); marks.light(e.p, Color(1.0, 0.8, 0.5), 4.0); place.struck(0.5, p.x); shake(0.6, e.v.normalized() * 0.4); stop = 0.07
		"boss_hit":
			var heavy: bool = e.heavy; if e.why != "crash": stop = maxf(stop, e.stop if e.blow else 0.03); beast.kick += e.d * (0.45 if heavy else 0.24); shake(0.34 if heavy else 0.18, e.d * (0.24 if heavy else 0.12)); sfx.play("heavy" if heavy else "hit", -3 if heavy else -5, 1.0 + 0.05 * pl.flow, 0.03); bits.sparks(p, -e.d, 16 if heavy else 8, 17); bits.flash(p, 2.4 if heavy else 1.5); marks.light(p, Color(1.0, 0.78, 0.5), 3.2 if heavy else 1.5); if heavy: marks.debris(p, 4, 8, Color(0.26, 0.14, 0.11), 0.7, -e.d, 0.22)
			place.struck(0.12 if heavy else 0.04, p.x); hud.took(p, _free_side(p), e.dmg, Color("64F5FF") if not e.blow else tone if pl.dull < 2 else Color("8D97A0")); chain = maxi(chain, pl.flow); if e.blow: hud.blow(e.why); used[e.why] = true; _learn("break_" if e.why == "break" else e.why)
		"wind": sfx.play("wind", -9)
		"ride": sfx.play("rev", -6, 0.7); shake(0.35); for i in 8: bits.steam(Vector3(-52.4, w.j.TOP + 5.2, -4.4), 2, 1.6, 4.0)
		"signal": sfx.play("ui", -4, 0.62 if e.k == "low" else 0.85)      # low bell, low bar
		"clear": sfx.play("slip", -12, 1.0 + 0.06 * minf(e.n, 8)); buzz(9); bits.sparks(e.at, Vector2(-1, 0.3), 7, 9, Color("FFD35C")); hud.pop(Vector3(p.x - 1.6, p.y + (1.0 if e.k == "low" else 0.2), 1), "CLEAN" if e.n < 2 else "CLEAN x%d" % e.n, Color("FFD35C"), 28 + 2 * minf(e.n, 8))
		"car_shakes": sfx.play("creak" if court else "growl", -3, 0.7 if court else 0.9); shake(0.2); if court: sfx.play("wind", -8, 0.6)
		"car_gone": sfx.play("crash", -3, 0.8); sfx.play("stomp" if court else "roar", -5 if court else -9, 0.9 if court else 1.15); shake(0.6); bits.dust(p, 18, 8, 2.0); bits.bits(p, 14, 11); marks.debris(p, 12, 11, Color(0.22, 0.13, 0.09), 0.4, Vector2(-1, 0.4), 0.4)
		"arrived": sfx.play("clang" if court else "charge", -8, 0.7); shake(0.5); bits.sparks(p, Vector2(-1, 0.4), 18, 10)
		"bridge": sfx.play("crash", -1, 0.7); sfx.play("roar", -6, 0.9); shake(0.9); hud.say("THE BRIDGE IS GONE", Color("E88A42")); bits.dust(p, 30, 10, 2.4); marks.debris(p, 14, 12, Color(0.2, 0.18, 0.17), 0.3, Vector2.ZERO, 0.45)
		"press_tell": if absf(p.x - pl.p.x) < 16: sfx.play("fizz", -12, 0.8)
		"press_hold": var d := absf(p.x - pl.p.x); if d < 18: sfx.play("stomp", -4 - d * 0.5, 0.85); shake(clampf(0.34 - d * 0.03, 0, 0.3)); for sx in [-1.0, 1.0]: bits.dust(p + Vector2(sx * e.w * 0.5, 0.2), 5, 5, 0.9)
		"fire_up": sfx.play("roar", -8, 0.6); sfx.play("fizz", 0, 0.6); shake(0.5); hud.pop(Vector3(pl.p.x, pl.p.y + 4.6, 1), "IT CLIMBS", Color("E88A42"), 54)
		"rest": sfx.play("glint", -6); bits.ring(p, 2.0, Color("FFD29A"), 0.4, 0.08)
		"held": sfx.play("catch", -4); sfx.play("zip", -9, 0.9); thread.caught(); bits.ring(e.a.p, 1.5, Color(0.39, 0.96, 1.0), 0.22, 0.07); hud.pop(Vector3(e.p.x, e.p.y + 2.6, 1), "OVER YOU GO" if e.over else "GOT YOU", Color("64F5FF"), 34)
		"grip": sfx.play("step", -8, 0.8); bits.dust(p, 3, 2.0, 0.4)
		"kick_off": _learn("kick"); sfx.play("kick", -9, 1.1); sfx.play("jump", -10, 1.1); weaver.squash = -0.2; bits.dust(p, 6, 4.0, 0.6)
		"vault": _learn("climb"); sfx.play("swing", -12, 0.9); weaver.squash = -0.12
		"boing": _learn("pad"); sfx.play("spring", -5, 1.0 if e.high else 0.9); sfx.play("jump", -8, 0.8); weaver.squash = 0.4; bits.dust(p, 10, 6.0, 0.9); bits.ring(p + Vector2(0, 0.3), 1.8, Color("FFD35C"), 0.25, 0.08); shake(0.12); if art and art.cine and art.cine.get("climb"): art.cine.climb.bump(e.s)
		"sail": _learn("sail"); sfx.play("dash", -12, 0.7); weaver.squash = -0.1
		"pins": sfx.play("snip", -8, 1.3); shake(0.15)
		"needle_tell": if absf(p.y - pl.p.y) < 14: sfx.play("cut_tell", -13, 1.2)
		"needle_out": if absf(p.y - pl.p.y) < 14: sfx.play("steel", -10, 1.25); bits.sparks(p, Vector2(e.d, 0), 5, 7)
		"wound": sfx.play("wound", -7); bits.ring(p, 1.5, Color("FFD35C"), 0.2, 0.1); weaver.squash = 0.12
		"guard":
			sfx.play("guard", -1); sfx.play("heavy", -7, 1.2); stop = 0.10; slow = 0.55; shake(0.45, Vector2(-pl.face * 0.35, 0)); bits.flash(p, 3.4, Color("FFD35C")); bits.ring(p, 2.8, Color("FFD35C"), 0.28, 0.14); bits.sparks(p, Vector2(-pl.face, 0.6), 22, 18); marks.light(p, Color(1.0, 0.85, 0.5), 5.0, 0.24); hud.pop(Vector3(p.x - pl.face * 2.0, p.y + 1.0, 1), "PARRY", Color("FFD35C"), 44); weaver.squash = -0.15; used["guard"] = true; _learn("guard")
		"slip": sfx.play("slip", -4); slow = 0.45; bits.ring(p, 2.0, Color("64F5FF"), 0.3, 0.08); hud.pop(Vector3(p.x, p.y + 1.4, 1), "CLOSE!", Color("64F5FF"), 38); used["slip"] = true; _learn("slip"); for q in 4: bits.put("spark", p - pl.dash_v.normalized() * q * 0.5, Vector2.ZERO, 0.3, 0.7 - q * 0.1, Color(0.2, 0.5, 0.6), 0, 0)
		"escape": bits.ring(p, 1.6, Color("64F5FF"), 0.25, 0.1); hud.pop(Vector3(p.x, p.y + 1.2, 1), "SAVED", Color("64F5FF"), 30)
		"trap": sfx.play("trap", -4); bits.ring(p + Vector2(0, 0.4), 1.7, Color("64F5FF"), 0.25, 0.08); used["trap"] = true; _learn("trap")
		"platform_gone": var c: Vector2 = e.s.r.get_center(); sfx.play("smash", -8, 0.8); bits.dust(c, 10, 5, 1.2); marks.debris(c, 6, 6, Color(0.22, 0.24, 0.26), 0.2, Vector2.ZERO, 0.3)
		"platform_back": sfx.play("land", -12, 0.7)
		"trap_gone": sfx.play("let_go", -16, 0.8)
		"take": sfx.play("catch", -7, 0.8); slow = minf(slow, 0.78); bits.ring(p, 1.2, Color("64F5FF"), 0.25, 0.07)
		"tie":
			sfx.play("tie", -5, 1.0 if e.tight else 0.88); for q in [e.a, e.b]: bits.ring(q, 1.4, Color("64F5FF"), 0.24, 0.08); bits.sparks(q, Vector2.ZERO, 5, 6, Color(0.6, 0.95, 1.0))
			used["tie"] = true; _learn("tie"); hud.blow("tie")
		"tie_no": sfx.play("ui", -6, 0.55); hud.pop(Vector3(p.x, p.y + 1.2, 1), {"far": "TOO FAR", "near": "TOO NEAR", "wall": "SOMETHING IS BETWEEN"}.get(e.why, "TIED ALREADY"), Color("F2EBDD"), 26)
		"wrist":      # the glove closes on the line: a click, a dry pull, and he is carried
			sfx.play("catch", -3, 0.86); sfx.play("tie", -7, 0.9); bits.ring(e.p, 1.9, Color("64F5FF"), 0.20, 0.08); bits.sparks(e.p, Vector2.ZERO, 8, 7, Color(0.6, 0.95, 1.0)); buzz(18); used["wrist"] = true; _learn("wrist" if e.a.boss else "cart"); if e.a.boss: stop = maxf(stop, 0.03); hud.pop(Vector3(e.p.x, e.p.y + 1.8, 1), "CARRIED", Color("64F5FF"), 34)
		"lost_ring": if absf(e.p.x - pl.p.x) < 5: sfx.play("let_go", -8, 0.75); bits.ring(e.a.p, 1.2, Color(0.5, 0.6, 0.65), 0.2, 0.05)
		"refund": _ghost(); sfx.play("glint", -13, 1.0 + 0.2 * e.n); bits.ring(p, 1.0, Color("64F5FF"), 0.16, 0.05)
		"pull": sfx.play("chain", -4, 0.8); sfx.play("gear", -9, 1.2); hud.pop(Vector3(e.p.x + 12, e.p.y + 2.4, 1), "HE PULLS THE SCENERY", Color("E88A42"), 34)
		"pulled": sfx.play("gear", -6, 0.8); place.struck(0.2, e.p.x)
		"cart": sfx.play("chain", -11, 1.4); sfx.play("ui", -9, 0.6)
		"cart_go": sfx.play("gear", -9, 1.25); sfx.play("creak", -11, 1.2)
		"cart_stop": sfx.play("clang", -9, 0.75); sfx.play("thud", -11, 1.2); bits.sparks(p + Vector2(e.d * 1.2, 0), Vector2(-e.d, 0.4), 6, 8); if e.held: shake(0.12, Vector2(e.d * 0.1, 0))
		"lift": sfx.play("chain", -8, 0.8); sfx.play("gear", -9, 0.9)
		"lift_stop": sfx.play("land", -7, 0.6); sfx.play("clang", -14, 0.7)
		"drum": sfx.play("clang", -6, 1.2); sfx.play("hit", -8); stop = maxf(stop, 0.03); bits.sparks(p, e.d, 9, 11); shake(0.10, e.d * 0.08)
		"ours": sfx.play("gear", -5, 1.1); sfx.play("glint", -7, 1.1); bits.ring(p, 1.8, Color("64F5FF"), 0.3, 0.07); hud.pop(Vector3(p.x, p.y + 2.2, 1), "LET DOWN" if e.why == "hall" else "YOUR LIFT", Color("64F5FF"), 34); _learn("drum")
		"pup_block": sfx.play("clang", -4, 0.95); bits.sparks(p, -e.d, 11, 10); shake(0.12, -e.d * 0.10); hud.pop(Vector3(p.x, p.y + 1.6, 1), "BLOCKED", Color("8D97A0"), 28)
		"pup_open": sfx.play("clang", -7, 0.7); sfx.play("glint", -7, 0.9); bits.ring(p, 1.8, Color("FFD35C"), 0.24, 0.07); hud.pop(Vector3(p.x, p.y + 1.9, 1), "OPEN", Color("FFD35C"), 34); _learn("shield")
		"ring_stays": sfx.play("tie", -11, 1.2); bits.ring(p + Vector2(0, 2.0), 1.3, Color("64F5FF"), 0.3, 0.05)
		"untie": if e.a.distance_to(e.b) > 0.5: cords.snap(e.a, e.b, Color("64F5FF")); sfx.play("let_go", -13, 0.8)
		"cut": sfx.play("snap", -8, 1.25); bits.sparks(p, pl.hit_dir, 8, 9, Color(0.6, 0.95, 1.0))
		"snap": var mid: Vector2 = e.p; sfx.play("snap", -3); cords.snap(mid, e.a, Color("FFD35C")); cords.snap(mid, e.b, Color("FFD35C")); bits.sparks(mid, Vector2.ZERO, 16, 14, Color("FFD35C")); shake(0.22)
		"link": if e.n >= 3: sfx.play("glint", -9, 0.9 + 0.08 * minf(e.n, 8)); hud.pop(Vector3(p.x, p.y + 2.4, 1), "CHAIN x%d" % e.n, Color("FFD35C"), 36 + 3 * mini(e.n, 8))
		"clang": sfx.play("clang", -5, 1.0 if e.kind == "weight" else 1.35); stop = maxf(stop, 0.04); shake(0.16, e.d * 0.12); bits.sparks(p, -e.d, 9, 12); bits.flash(p, 1.4)
		"drop": sfx.play("chain", -4); bits.sparks(p + Vector2(0, 1.2), Vector2.UP, 12, 9); _learn("iron"); shake(0.15)
		"thud": var k := clampf(e.speed / 20.0, 0.2, 1) * (1.0 if e.kind == "weight" else 0.4); if absf(p.x - pl.p.x) < 30: sfx.play("thud", -9 + 7 * k); shake(0.5 * k, Vector2(0, -0.2 * k)); bits.dust(p, int(6 + 12 * k), 6, 1.3); if e.kind == "weight": marks.scar(Vector3(p.x, p.y, -0.7), Vector3.UP, Vector2(3.0, 2.0), 0.6); marks.debris(p, 5, 7, Color(0.24, 0.24, 0.24), 0.2, Vector2.ZERO, 0.24)
		"shatter": sfx.play("smash", -10, 1.3); marks.debris(p, 9, 9, Color(0.40, 0.17, 0.10), 0.5, Vector2.ZERO, 0.3)
		"part":
			if e.st == 2: sfx.play("loose", -5); bits.sparks(p, Vector2(0, 1), 10, 9); hud.pop(Vector3(p.x, p.y + 1.6, 1), boss.Parts.ALL[e.k].name + " LOOSE", Color("FFD35C"), 30); shake(0.12)
			else: bits.sparks(p, Vector2(0, 1), 5, 7)
		"part_off":
			sfx.play("part", -1); stop = maxf(stop, 0.09); shake(0.6, Vector2(signf(p.x - boss.x) * 0.3, 0)); bits.sparks(p, Vector2(signf(e.v.x), 1), 26, 17); bits.flash(p, 3.4); marks.light(p, Color(1.0, 0.7, 0.4), 5.0, 0.26); marks.debris(p, 9, 11, Color(0.24, 0.15, 0.12), 0.7, Vector2(signf(e.v.x) * 0.5, 0.4), 0.28); place.struck(0.15, p.x); hud.pop(Vector3(p.x, p.y + 1.2, 1), boss.Parts.ALL[e.k].name + " OFF", Color("FFD35C"), 46); if e.why != "blow": _learn("part_hint")
			if e.k in ["pipes", "gun"]: marks.tear(beast.own[e.k], Vector3(e.v.x * 0.8, 12.0, -4.5))
			for q in 3: _smoke(1.2)
		"finish":
			used["finish_" + e.k] = true; _learn("part_hint"); _learn("fin_" + e.k); slow = 0.4; hud.pop(Vector3(p.x + 1.5, p.y + 2.2, 1), {"power": "POWER", "extract": "TORN OUT", "momentum": "LAUNCH"}[e.k], Color("FFD35C"), 60)
			match e.k:
				"power": sfx.play("break", -4); stop = 0.15; shake(0.9, pl.hit_dir * 0.5); bits.ring(p, 4.5, Color("FFD35C"), 0.35, 0.10); marks.debris(p, 12, 13, Color(0.24, 0.16, 0.13), 0.8, pl.hit_dir, 0.34)
				"extract": sfx.play("zip", -3, 0.7); sfx.play("snap", -5, 0.8); stop = 0.10; shake(0.5); bits.ring(p, 3.0, Color("64F5FF"), 0.3, 0.10)
				"momentum": sfx.play("spring", -2, 0.75); sfx.play("gold", -5); shake(0.4, Vector2(0, -0.4)); bits.ring(p, 3.2, Color("FFD35C"), 0.4, 0.12); for q in 7: bits.put("spark", p + Vector2((q - 3) * 0.35, 0), Vector2((q - 3) * 0.6, 15 + randf() * 6), 0.4, 0.06, Color(1.0, 0.82, 0.36), 0, 3)
		"choke": _learn("choke"); sfx.play("crash", -4, 1.15); sfx.play("steam", 0); stop = 0.10; slow = 0.5; shake(0.7); for q in 8: _smoke(1.8)
		"steam_tell": if absf(p.x - pl.p.x) < 22: sfx.play("fizz", -8, 0.6); bits.steam(Vector3(p.x, p.y - 0.8, 0.4), 1, 0.7, 2.0)
		"steam": if absf(p.x - pl.p.x) < 22: sfx.play("steam", -5)
		"gear":
			_learn("gear"); sfx.play("gear", -2); shake(0.3); place.struck(0.3, p.x); bits.sparks(p + Vector2(0, 0.2), Vector2.UP, 12, 9); if e.why == "him": buzz(20)
		"gear_rest": _learn("lift"); sfx.play("land", -8, 0.6)
		"gear_choke": sfx.play("crash", -6, 1.3); bits.sparks(w.gear.c, Vector2.ZERO, 24, 13); shake(0.4); hud.pop(Vector3(w.gear.c.x, w.gear.c.y + 1.5, 1), "IT IS STUCK", Color("FF5049"), 34)
		"feat": sfx.play("knot", -7, 0.8 + 0.12 * e.n)
		"unbound": sfx.play("unbound", 0); slow = 0.45; stop = 0.05; shake(0.4); bits.ring(p, 3.5, Color("64F5FF"), 0.4, 0.12); bits.ring(p, 5.0, Color("FFD35C"), 0.5, 0.08); marks.light(p, Color(0.6, 0.95, 1.0), 5.0, 0.4); hud.say("UNBOUND", Color("64F5FF")); used["unbound"] = true; _learn("unbound")
		"bound": sfx.play("let_go", -6, 0.6); bits.ring(p, 1.6, Color(0.5, 0.6, 0.65), 0.3, 0.06)
		"blocked": sfx.play("clang", -6, 1.4); bits.sparks(p, Vector2.ZERO, 12, 11); hud.pop(Vector3(p.x, p.y + 1.2, 1), "BLOCKED", Color("64F5FF"), 30)
		"chain_done": hud.linked(e.n, e.steps)
		"steal": sfx.play("steal", -2); stop = 0.07; slow = 0.6; shake(0.4, Vector2(-boss.face * 0.3, 0)); bits.ring(p, 2.6, Color("FFD35C"), 0.28, 0.12); marks.light(p, Color(1.0, 0.8, 0.45), 4.0, 0.22); hud.pop(Vector3(p.x, p.y + 1.8, 1), "HIS SWING IS YOURS" if court else "ITS CHARGE IS YOURS", Color("FFD35C"), 38); used["steal"] = true; _learn("steal"); for q in 6: bits.put("spark", p + Vector2(randf() - 0.5, randf() - 0.5) * 2, (pl.p - p) * 3.0, 0.3, 0.09, Color(1.0, 0.75, 0.3), 0, 0)
		"spend": sfx.play("wound", -10, 1.2)
		"board": _learn("rail"); sfx.play("catch", -9, 0.7); bits.sparks(p - Vector2(0, T.HY), Vector2.UP, 5, 6, Color(0.6, 0.95, 1.0))
		"spring": sfx.play("spring", -10 + 7 * e.draw, 1.25 - 0.35 * e.draw); bits.ring(p - Vector2(0, T.HY), 1.0 + e.draw, Color("FFD35C") if e.stage >= 2 else Color("64F5FF"), 0.24, 0.08); shake(0.2 * e.draw); if e.stage >= 2: _learn("spring"); fling_t = 0.3
		"trip": sfx.play("guard", -4, 0.75); sfx.play("crash", -7, 1.2); stop = 0.08; shake(0.6, e.d * 0.4); bits.sparks(p, e.d, 22, 16, Color(0.6, 0.95, 1.0)); bits.dust(p, 14, 7, 1.6); hud.pop(Vector3(p.x, p.y + 3.0, 1), "TRIPPED", Color("64F5FF"), 40); _grit(3)
		"reel": sfx.play("growl", -5, 1.35); if e.why == "stop": hud.pop(Vector3(p.x, p.y + 1.5, 1), "STOPPED", Color("FFD35C"), 38); bits.sparks(p, Vector2(-boss.face, 0.8), 14, 12)
		"fall":
			sfx.play("crash", -2, 0.82); sfx.play("roar", -7, 1.25); stop = 0.12; slow = 0.5; shake(0.9); marks.light(p, Color(1.0, 0.8, 0.45), 6.0, 0.3); bits.dust(Vector2(p.x, boss.y), 24, 8, 2.0); marks.debris(p, 12, 11, Color(0.24, 0.18, 0.16), 0.6, Vector2.ZERO, 0.3); place.struck(0.7, p.x); if not _choose(): hud.say("IT IS DOWN", Color("FFD35C"))      # who still learns reads what to do with it, not a headline
			_grit(5); for q in 6: _smoke(1.5)
		"up": sfx.play("rev", -7, 0.8); for q in 4: _smoke(1.3)
		"gore": sfx.play("horns", -3); bits.dust(Vector2(p.x, boss.y), 8, 5, 1.2); bits.arc(p + Vector2(boss.face * 0.3, 0), e.d, 2.6, Color(1.0, 0.36, 0.2), {"span": 2.4, "still": true}); shake(0.15)
		"tail": sfx.play("tail", -2); bits.arc(Vector2(boss.x - boss.face * 1.5, boss.y + 1.0), e.d, 4.4, Color(1.0, 0.36, 0.2), {"span": 0.9, "still": true}); bits.dust(Vector2(p.x - boss.face * 1.6, boss.y), 10, 6, 1.2); shake(0.2)
		"clank": hud.blow(pl.id); sfx.play("parry", -9, 0.7); bits.sparks(p, -e.d, 5, 9, Color(0.7, 0.75, 0.8)); hud.took(p, _free_side(p), e.dmg, Color(0.6, 0.65, 0.7)); shake(0.08); clank_t = 1.4
		"parry": used["bolt"] = true; sfx.play("parry", -4); stop = 0.06; bits.ring(p, 2.2, Color("FFD35C"), 0.24, 0.10); bits.flash(p, 2.6, Color("FFD35C")); shake(0.2); hud.pop(Vector3(p.x + _free_side(p) * 2.2, p.y + 0.6, 1), "RETURN", Color("FFD35C"), 32)
		"hurt":
			hurts += 1; if w.j: w.j.clear = 0
			lost = e.why if LOST.has(e.why) or court and court.LOST.has(e.why) else lost; if why_of(e.why) != "": hud.pop(Vector3(p.x, p.y + 1.7, 1), why_of(e.why), hud.PAIN, 46)
			sfx.play("hurt", -2); stop = 0.09; shake(0.55); hud.hurt = 1.0; weaver.hurt = 0.4; bits.sparks(p, Vector2.ZERO, 14, 12, Color(1, 0.35, 0.2)); bits.flash(p, 2.8, Color(1, 0.4, 0.25))
		"die": lost = "climb" if e.why == "fire" and pl.p.x < 110 else lost; sfx.play("die", -4); bits.sparks(p, Vector2.ZERO, 26, 13, Color(1, 0.4, 0.25)); bits.ring(p, 3.2, Color(1, 0.35, 0.2), 0.4); shake(0.4)
		"roar":
			sfx.play("roar", -1); shake(0.7); hud.say("THE STAMPEDE", Color("E88A42")); bits.ring(p, 9, Color(0.8, 0.4, 0.2), 0.6, 0.03); for q in 8: _smoke(1.6)
			if mode == "play" and not prefs.lesson: prefs.lesson = true; prefs.write()
		"phase":
			sfx.play("roar", 0, 0.92 - 0.08 * e.n); shake(0.9); stop = 0.12; bits.ring(p, 9, Color(1.0, 0.4, 0.2), 0.6, 0.08); bits.bits(p + Vector2(0, 1), 26, 13, Color("5A2118")); bits.sparks(p, Vector2.UP * -1, 24, 18); marks.light(p + Vector2(0, 1), Color(1.0, 0.45, 0.2), 6.0, 0.4); marks.debris(p + Vector2(0, 1), 14, 13, Color(0.17, 0.10, 0.09), 0.6, Vector2.ZERO, 0.4); place.struck(0.8, p.x); place.act = e.n
			while beast.torn < e.n:
				var q := 0; for c in beast.armour[beast.torn].get_children(): marks.tear(c, Vector3(-boss.face * (4.5 + 2.6 * beast.torn + 2.4 * q), 13.0 - 2.0 * q, -5.5)); q += 1
				beast.torn += 1
			_grit(5); for q in 10: _smoke(1.4)
		"tell":
			if e.k == "over":
				sfx.play("over", -6); hud.pop(Vector3(boss.x, boss.y + 6.2, 1), "OVERDRIVE", Color("FF5049"), 54); place.struck(0.3, boss.x); for q in 8: _smoke(1.7)
			elif e.k == "charge":
				sfx.play("rev", -4, 1.0 + 0.1 * boss.phase, 0.02); bits.dust(Vector2(boss.x - boss.face * 2, boss.y), 12, 6, 1.4); for q in 6: _smoke(1.3)
			elif e.k == "shake": sfx.play("shake", -5)
			elif e.k in ["gore", "tail"]: sfx.play("growl", -6, 1.25 if e.k == "gore" else 1.45)
			elif e.k == "stomp": sfx.play("growl", -4, 0.72); sfx.play("wind", -8, 0.7)      # each blow has its own voice: low breath, then the floor
			else: sfx.play("glint", -8, 0.8); sfx.play("fizz", -9, 1.3)      # bolts: it glows and hisses
		"charge":
			sfx.play("charge", -2, 1.25 if e.get("over", false) else 1.0); if e.get("over", false): sfx.play("dash", -4, 0.6); shake(0.35); bits.ring(p + Vector2(0, 1.5), 4.0, Color("FF5049"), 0.3, 0.1)
			bits.dust(Vector2(boss.x - boss.face * 2.6, boss.y), 12, 7, 1.6); shake(0.2)
		"brake": sfx.play("growl", -4, 1.3); bits.sparks(p, Vector2(boss.face, 0.4), 18, 12)
		"crash": sfx.play("crash", -1); shake(0.95, Vector2(boss.face * 0.6, 0)); stop = 0.08; bits.bits(p, 24, 13); bits.dust(p, 18, 6, 2.0); bits.flash(p, 4); var wx: float = w.ARENA.position.x if boss.face < 0 else w.ARENA.end.x; marks.scar(Vector3(wx, boss.y + 2.1, -0.4), Vector3(-boss.face, 0, 0), Vector2(5.2, 5.2)); marks.light(p, Color(1.0, 0.62, 0.3), 6.0, 0.28); marks.debris(p, 14, 12, Color(0.20, 0.23, 0.26), 0.9, Vector2(-boss.face * 0.8, 0), 0.4); place.struck(1.0, p.x); _grit(6)
		"stomp": sfx.play("stomp", -1); shake(0.75, Vector2(0, -0.4)); bits.dust(p, 20, 9, 1.4); marks.scar(Vector3(p.x + 1.4 * boss.face, p.y, -0.7), Vector3.UP, Vector2(6.0, 3.6), 0.6); marks.light(p + Vector2(0, 1), Color(1.0, 0.6, 0.3), 4.0, 0.24); marks.debris(p, 10, 10, Color(0.24, 0.24, 0.24), 0.2, Vector2.ZERO, 0.32); place.struck(0.7, p.x); _grit(5)
		"spit": sfx.play("spit", -3); bits.flash(p, 3.0, Color(1, 0.5, 0.2)); marks.light(p, Color(1.0, 0.45, 0.2), 3.0); shake(0.2)
		"shake": bits.ring(p, 5.0, Color("FF5049"), 0.25, 0.10); shake(0.4); sfx.play("heavy", -6)
		"buck": sfx.play("growl", -6, 1.4); sfx.play("dash", -8)
		"fizz": sfx.play("fizz", -14); bits.sparks(p, Vector2.ZERO, 4, 6)
		"boss_die":
			sfx.play("boom", 0); sfx.play("roar", -4, 0.7); stop = 0.22; slow = 0.22; shake(1.0); place.struck(1.0, p.x); place.act = 3; marks.light(p, Color(1.0, 0.75, 0.45), 9.0, 0.6); marks.debris(p, 26, 17, Color(0.24, 0.18, 0.16), 1.0, Vector2.ZERO, 0.5); _grit(8); for i in 5: bits.bits(p + Vector2(randf() - 0.5, randf()) * 3, 14, 17)
			bits.sparks(p, Vector2.ZERO, 40, 24); bits.dust(p, 26, 9, 2.6); bits.ring(p, 13, Color(0.9, 0.62, 0.32), 0.8, 0.03); bits.flash(p, 7, Color(1, 0.85, 0.6), 0.16); if mode == "title": return
			won()
func act_of(n: int) -> int: return 4 if court and n >= 2 else n
func why_of(k: String) -> String: return heaven.WHY.get(k, WHY.get(k, "")) if heaven else court.WHY.get(k, WHY.get(k, "")) if court else WHY.get(k, "")
func hint_of(k: String) -> Array:
	if heaven and heaven.HINT.has(k): return heaven.HINT[k]
	if k.begins_with("lost_"): var q := k.trim_prefix("lost_"); return court.LOST[q] if court and court.LOST.has(q) else LOST[q]
	return court.HINT[k] if court and court.HINT.has(k) else HINT[k]
## what this fight has earned: bit 0..2 = view/court.gd KNOTS
var earned := 0
func _crowned() -> void:
	earned = tally.knots(court.QUICK); if eased: earned = 0; return
	prefs.crowns = maxi(prefs.crowns, boss.grade + 1); prefs.knots[str(boss.grade)] = int(prefs.knots.get(str(boss.grade), 0)) | earned; if new_best: prefs.times[_race_of()] = clock
	prefs.write()
func won() -> void:
			mode = "win"; win_t = -1.6; final_t = 1.7; new_best = not eased and (best() == 0 or clock < best()); keep_tally(); prefs.far = 0; prefs.cords = 0; prefs.write(); if court: _crowned(); return
			if new_best: prefs.set("best" if from == 0 else "best_b", clock); prefs.write()
## he lets go: how good it was is heard and seen, and it never stops the picture
## 13.0: on the king's way nothing is left hanging in the air behind him: no lines, no band, no shadows of himself. The owner sees that as a blur
func smears() -> bool: return prefs.streaks and not (court and w.j)
func _ghost() -> void: if smears() and mode != "title": ghosts.leave()
func _let_off(e: Dictionary, p: Vector2) -> void:
	if _last_open: _ghost()
	var k: int = e.get("tier", 2 if e.gold else 0); var dv := pl.v.normalized(); sfx.play(["let_go", "let_go", "gold", "gold"][k], [-9, -7, -7, -4][k], [1.0, 1.16, 0.94, 1.12][k])
	if k == 1: bits.sparks(p, -dv, 4, 7, Color(0.6, 0.95, 1.0))
	if k < 2: return
	bits.ring(p, 1.0 + 0.3 * k, Color("FFD35C"), 0.22, 0.07); bits.sparks(p, -dv, 5 * k, 11); hud.pop(Vector3(p.x - signf(pl.v.x) * 2.0, p.y + 0.4, 0), "PERFECT" if k == 3 else "GOLD", Color("FFD35C"), 22 + 4 * k)
	if k == 3: for q in 4: bits.put("spark", p + Vector2(-dv.y, dv.x) * (q - 1.5) * 0.45 - dv * randf(), dv * 7, 0.20, 0.05, Color(0.6, 0.5, 0.25), 0, 3)
## how hard the hardest of the tied threads pulls is heard: it creaks faster, and in the last stage it cries out
var creak_t := 0.0; var strain := 0
func _taut(real: float) -> void:
	var ten := 0.0; for l in w.ties.lines: ten = maxf(ten, l.ten)
	var s: int = Cords.Ties.stage(ten); if s > strain and s == 3 and mode == "play": sfx.play("strain", -6)
	strain = s; creak_t -= real * (0.5 + 2.5 * ten); if s > 0 and creak_t < 0 and mode == "play" and not paused: creak_t = 0.55; sfx.play("creak", -20 + 10 * ten, 0.8 + 0.7 * ten)
## what each blow looks and sounds like: how wide it opens, how thick, how long it stays
const CUT := {"lash": [2.3, 0.30, 0, 0, 1.12], "twin": [2.3, 0.30, 1, 0, 1.24], "cross": [2.7, 0.42, 0, 1, 0.92], "heavy": [3.0, 0.62, 0, 0, 0.66], "rise": [2.6, 0.40, 1, 0, 1.0], "air": [2.6, 0.32, 0, 0, 1.18], "orbit": [5.6, 0.26, 0, 0, 0.95], "cyclone": [1.2, 0.5, 0, 0, 0.72], "bounce": [1.3, 0.55, 0, 0, 0.85], "grapple": [1.6, 0.5, 1, 0, 0.9], "sling": [1.5, 0.7, 0, 0, 0.6], "break": [1.7, 0.95, 0, 1, 0.5], "counter": [2.4, 0.55, 1, 1, 0.8],
	"upper": [2.7, 0.46, 1, 0, 0.82], "through": [0, 0.4, 0, 0, 1.2], "dive": [0, 0.6, 0, 0, 0.7], "toss": [2.2, 0.4, 0, 0, 0.85], "flykick": [0, 0.5, 0, 0, 0.8], "snip": [2.6, 0.36, 0, 0, 1.0], "drive": [0, 0.5, 0, 0, 0.7], "hammer": [0, 0.7, 0, 0, 0.55], "trip": [0, 0.4, 1, 0, 0.95], "heel": [0, 0.4, 0, 0, 1.0], "axe": [0, 0.5, 0, 0, 0.8], "swingkick": [0, 0.5, 0, 0, 0.7], "yoyo": [0, 0.4, 0, 0, 0.9], "world": [0, 0.4, 0, 0, 0.8], "meteor": [0, 0.7, 0, 0, 0.6], "draw": [0, 0.5, 0, 0, 1.1], "slam": [0, 0.6, 0, 0, 0.62], "clash": [0, 0.6, 0, 0, 0.66], "driver": [0, 0.7, 0, 0, 0.58], "hurl": [0, 0.5, 0, 0, 0.7], "knee": [0, 0.5, 0, 0, 0.9], "hook": [0, 0.5, 0, 0, 0.85], "bungee": [0, 0.7, 0, 0, 0.6]}
func _swung(e: Dictionary, p: Vector2, tone: Color) -> void:
	var c: Array = CUT[e.id]; var o: Dictionary = K.A[e.id]; var up: float = o.f[0] * K.F * (1.0 - 0.6 * pl.power if e.id in K.WOUND else 1.0); if e.id == "break": sfx.play("break", 0); shake(0.7, e.d * 0.5)
	var gold: bool = e.id in ["counter", "sling", "break"] or e.id == "heavy" and pl.power >= 1; var col := Color("FFD35C") if gold else tone
	if weaver is Weaver and c[0] > 0: bits.arc(p, e.d, o.reach * 0.96, col, {"span": c[0], "thick": c[1], "flip": c[2] == 1, "wait": up, "life": o.f[1] * K.F + 0.10})
	if weaver is Weaver and c[3]: bits.arc(p, e.d, o.reach * 0.8, col, {"span": c[0], "thick": c[1] * 0.7, "flip": c[2] == 0, "wait": up + 0.03, "life": o.f[1] * K.F + 0.10})
	if e.id in ["flykick", "dive"]: sfx.play("swing", -9, 0.62); return      # only air: the wood is heard when he is there, and only then
	if e.id in Hero.FEET: sfx.play("kick", -7, c[4])
	elif e.id in Hero.REEL: sfx.play("reel", -8, c[4]); sfx.play("whirl", -10, c[4])
	else: sfx.play("swing", -7 if o.has("heavy") else -10, c[4])
	if e.id in ["heavy", "sling", "counter"]: sfx.play("dash", -10, 0.8)
	if e.id in ["rise", "bounce", "counter", "sling"]: for q in 5: bits.put("spark", p + Vector2(-e.d.y, e.d.x) * (q - 2) * 0.35, e.d * (6 + randf() * 6), 0.2, 0.05, col * 0.8, 0, 2)
var _last_open := false; var _last_a := Vector2.ZERO; var torn_t := 1.0; var used := {}; var hurts := 0; var signs; var cords; var works; var dbg; var tally := Tally.new(); var tries := 0
func P_kick(p: Vector2, side: int) -> void: bits.put("dust", p + Vector2(side * 0.3, 0.1), Vector2(side * (4 + randf() * 5), 0.4 + randf()), 0.45, 0.6, Color(0.45, 0.50, 0.54, 0.34), 0, 4, 0.3)
## the side of a blow where a number hides neither him nor his ring
func _free_side(p: Vector2) -> float: var x: float = pl.a.p.x if pl.a else _last_a.x; return -signf(x - p.x) if absf(x - p.x) > 0.8 else -pl.face
func _smoke(k: float) -> void: bits.steam(Vector3(boss.x + 0.45 * boss.face, boss.y + 4.3, 0.0), 1, 1.1 * k, 3.6 * k, -boss.vx * 0.25)
## what was lying on the beams up there comes down when the hall is struck
func _grit(n: int) -> void:
	for i in n:
		var x := cam.position.x + (randf() - 0.5) * 24; var y := cam.position.y + 5.0 + randf() * 3; var z := -3.4 + randf() * 2.4
		for j in 4: bits.put("dust", Vector2(x + (randf() - 0.5) * 0.7, y + randf() * 1.6), Vector2((randf() - 0.5) * 0.7, -2.0 - randf() * 2.0), 1.1 + randf() * 0.7, 0.7 + randf() * 0.7, Color(0.50, 0.46, 0.40, 0.26), 6.0, 1.1, z)
		marks.debris(Vector2(x, y), 1, 1.0, Color(0.16, 0.15, 0.14), 0.0, Vector2.ZERO, 0.16)
## what goes on in the place without anybody: drops, steam, smoke, sparks under the wheels
func _breathe(dt: float) -> void:
	if heaven: heaven.breathe(dt); return
	if kind != "beast" or dt <= 0: return
	var bull: bool = court == null
	place.busy = 0.0 if not boss.on else 0.25 + 0.25 * boss.phase + (0.5 if boss.st in ["charge", "tell_charge"] else 0.0)
	drip_t -= dt; if drip_t < 0: drip_t = 0.35 + randf() * 0.5; for q in place.pools: if absf(q.x - pl.p.x) < 26 and randf() < 0.5: bits.drip(q, 11.0)
	if w.j and w.j.riding():      # the wheels over the joints, the smoke, the wind
		clack_t -= dt; if clack_t < 0: clack_t = 0.62 / maxf(0.3, w.j.fast()); sfx.play("land", -17, 0.62, 0.02)
		bits.steam(Vector3(-52.0, w.j.TOP + 5.2, -4.4), 1, 1.8, 4.6, -14.0 * w.j.fast())
	if w.j and w.j.fire.on and pl.p.x < 110 and randf() < 0.5: bits.put("spark", Vector2(lerpf(88.5, 103.5, randf()), w.j.fire.y + 0.6), Vector2((randf() - 0.5) * 2, 4 + randf() * 5), 1.0 + randf() * 0.7, 0.07, Color(1.0, 0.45, 0.15), -1.0, 0.4, 0.2)
	steam_t -= dt; if steam_t < 0:
		steam_t = 0.10; for q in place.vents: if absf(q.x - pl.p.x) < 28 and randf() < 0.12 + 0.5 * place.busy + place.jolt: bits.steam(q, 1, 0.8, 3.4)
		if bull and boss.on and boss.hp > 0 and (randf() < 0.3 + 0.2 * boss.phase or boss.st in ["charge", "tell_charge"]): _smoke(0.8 + 0.25 * boss.phase)
		if bull and boss.st == "die" and boss.t < 7: bits.steam(Vector3(boss.x + (randf() - 0.5) * 3, boss.y + 2.6, 0.6), 1, 1.5, 2.4)
	if bull and boss.on and boss.phase >= 1 and boss.hp > 0: torn_t -= dt; if torn_t < 0: torn_t = (0.9 if boss.phase == 1 else 0.45) * (0.5 + randf()); bits.sparks(Vector2(boss.x + 1.2 * boss.face, boss.y + 2.9), Vector2(-boss.face * 0.4, 1.0), 5, 9)      # DAMAGE STATE: where the plates were it spits
	if not w.fires.is_empty() and randf() < 0.35: var q = w.fires[randi() % w.fires.size()]; bits.put("spark", Vector2(lerpf(q.x0, q.x1, randf()), q.y + 0.8), Vector2((randf() - 0.5) * 1.5, 2.5 + randf() * 2.5), 0.9 + randf() * 0.6, 0.06, Color(1.0, 0.45, 0.15), -1.0, 0.6, 0.2)      # EMBERS
	if bull and boss.on and absf(boss.vx) > 6 and boss.st not in ["charge"]: bits.sparks(Vector2(boss.x + boss.face * 1.4, boss.y + 0.1), Vector2(boss.face, 0.35), 1, 8)      # wheels that slide

# ------------------------------------------------------------------ the picture
## the eye rests on the floor he jumps from: a jump does not lift the whole town. On the thread, high up or falling it goes with him
var rest := 0.0
var look_y := 0.0
func _calm(p: Vector2) -> float:
	if pl.ground or pl.a or boss.on or w.j == null: rest = p.y
	else: rest = clampf(rest, p.y - 2.9, p.y + 0.4)
	return rest
var up_k := 0.0; var fight_k := 0.0; var fight_c := {}
## everybody of the fight he stands in: a box round them and him, or nothing
func _ring_of(p: Vector2) -> Dictionary:
	var b := {"x0": p.x, "x1": p.x, "y0": p.y, "y1": p.y}; var n := 0
	for q in w.puppets.alive(): if q.kind != "disc" and absf(q.p.x - p.x) < 11.0 and absf(q.p.y - p.y) < 8.0: n += 1; b.x0 = minf(b.x0, q.p.x); b.x1 = maxf(b.x1, q.p.x); b.y0 = minf(b.y0, q.p.y); b.y1 = maxf(b.y1, q.p.y + (2.4 if q.kind == "acro" else 0.0))      # the board with the ropes hangs over the upper edge: who is up there stays under it
	var up = pl.air.lifted; if up and pl.air.on() and n > 0: b.y1 = maxf(b.y1, up.y + 6.2); b.y0 = minf(b.y0, up.y + 0.7)      # 16.0: he goes up there and somebody goes after him: the eye is there first, and the floor stays in the picture
	return b if n > 0 else {}
func _want() -> Vector3:
	if heaven: return heaven.eye(tan(deg_to_rad(18)), get_viewport().get_visible_rect().size.aspect())
	if mode == "title" and court: var pk := get_viewport().get_visible_rect().size.aspect(); return Vector3(boss.mid - 9.5 + sin(started * 0.13) * 0.4 - maxf(0, pk - 1.78) * 4.5, 13.4 + sin(started * 0.17) * 0.15, 33.5)
	if mode == "title" and kind == "beast": var pa := get_viewport().get_visible_rect().size.aspect(); return Vector3(w.ARENA.position.x + 31.0 + sin(started * 0.13) * 0.35 - maxf(0, pa - 1.78) * 1.6, 7.7 + sin(started * 0.17) * 0.12, 15.6)
	if mode == "win" and court: var hk := 32.0 * tan(deg_to_rad(18)) * get_viewport().get_visible_rect().size.aspect(); return Vector3(clampf(boss.limbs[2].p.x, w.ARENA.position.x + hk - 4, w.ARENA.end.x - hk + 4), w.ARENA.position.y + 9.0, 32.0)
	if mode == "win" and kind == "beast": var half := 18.0 * tan(deg_to_rad(18)) * get_viewport().get_visible_rect().size.aspect(); return Vector3(clampf(boss.x, w.ARENA.position.x + half - 5, w.ARENA.end.x - half + 5), w.ARENA.position.y + 3.3, 18.0)
	var p := pl.p; var x := p.x + lead; var fl: float = _calm(p) if boss else p.y; var y := fl + 2.3 + (clampf(pl.v.y * 0.05, -1.6, 0.8) if pl.a or absf(fl - p.y) > 2.8 or fl == p.y or fl > p.y else 0.0); var z := 18.6 + clampf(pl.speed() - 10, 0, 16) * 0.16; if pl.a and not pl.a.foe: x = lerpf(x, pl.a.p.x, 0.3); y = lerpf(y, pl.a.p.y - 4.0, 0.35); z += 1.4
	elif pl.aim and pl.aim.zip: y = lerpf(y, pl.aim.p.y - 5.0, 0.5); z += 1.5
	if w.j and p.x < -640: look_y = lerpf(look_y, -3.4 if pl.cl.open() else 2.2 if pl.cl.holds() or pl.cl.flew > 0 else -1.6 if not pl.ground and pl.v.y < -8 else 0.0, 1.0 - exp(-3.0 * get_process_delta_time())); y += look_y; z += 4.0 * smoothstep(0.0, -3.4, look_y)      # up the wall he looks up, on the way down he looks down
	if w.j and p.x < 104 and p.x > -298: var on_train: bool = w.j.riding(); var far := 1.0 if on_train else 0.55; z = maxf(z, 19.5 + 6.5 * far); if on_train: var hu: Array = w.j.hunter(); var close := smoothstep(26.0, 15.0, p.x - hu[1]) if hu[0] else 0.0; z += 1.5 + 2.5 * close - (3.0 if hud.touch else 0.0); x = p.x + lerpf(3.4 if hu[0] else 4.4, -1.0, close); y = maxf(fl + 1.6, w.j.TOP + 2.6)
	if w.j and p.x < w.ARENA.position.x and not boss.on: var back := (5.5 if not w.j.riding() else 2.5) * smoothstep(0.0, 8.0, w.ARENA.position.x - p.x); z += back; y += back * 0.17      # 3.1: he said the eye is far too near
	if w.j and p.x < -700:      # over the pins he has to see where he comes down, however high he is
		var pit := smoothstep(-737.0, -731.0, p.x) * smoothstep(-703.0, -707.0, p.x); var see := 48.9 + (1.6 if hud.touch else 0.0); z = maxf(z, lerpf(z, (p.y + 4.8 + see) / (2.0 * tan(deg_to_rad(18))), pit)); y = lerpf(y, minf(y, z * tan(deg_to_rad(18)) - see), pit)
	if w.strong and w.strong.q and w.strong.q.st != "come" and pl.a == null: var gx: float = w.strong.q.p.x - p.x; x = lerpf(x, p.x + clampf(gx, -11.0, 11.0) * 0.5, 0.75); z += -3.0 + clampf(absf(gx) - 6.0, 0, 9) * 0.85; y += 0.7      # both of them in the picture
	if w.j and w.has("hold") and mode == "play" and not boss.on:      # 14.0: a fight is looked at from nearer, as near as all of them fit; on the rope the eye stands back again
		var c := _ring_of(p); var on_: bool = not c.is_empty() and pl.a == null and not (w.strong and w.strong.q); fight_k = move_toward(fight_k, 1.0 if on_ else 0.0, get_process_delta_time() * (1.6 if on_ else 1.1)); if not c.is_empty(): fight_c = c
		if fight_k > 0.0 and not fight_c.is_empty():
			var tn := tan(deg_to_rad(18)); var asp := get_viewport().get_visible_rect().size.aspect(); var hw: float = maxf(absf(fight_c.x1 - fight_c.x0) * 0.5 + 3.6, 5.0) * (1.18 if hud.touch else 1.0); var hh: float = (maxf(fight_c.y1, p.y) - minf(fight_c.y0, p.y)) * 0.5 + 2.6; var zz := minf(z, maxf(16.5, maxf(hw / tn / asp, hh / tn))); var ease_ := smoothstep(0.0, 1.0, fight_k)
			x = lerpf(x, clampf((fight_c.x0 + fight_c.x1) * 0.5, p.x - 5.0, p.x + 5.0), 0.7 * ease_); y = lerpf(y, (maxf(fight_c.y1, p.y) + minf(fight_c.y0, p.y)) * 0.5 + 0.5, 0.8 * ease_); z = lerpf(z, zz, ease_)
	if w.j and mode == "play" and not boss.on:      # 16.0: up with one of them. His head never comes behind the bar at the top, and the floor he will come down on stays in the picture
		var a_ = pl.air; up_k = move_toward(up_k, 1.0 if a_.on() and pl.a == null and (a_.lifted != null or a_.after < 3.0 and not pl.ground) else 0.0, get_process_delta_time() * (9.0 if a_.after < 3.0 else 4.0))
		if up_k > 0.0:
			var tn2 := tan(deg_to_rad(18)); var head: float = p.y + 1.7 + maxf(pl.v.y, 0.0) * 0.18; if a_.lifted: head = maxf(head, a_.lifted.p.y + 0.4)
			var low: float = maxf(w.floor_under(p.x, p.y), p.y - 14.0) - (2.6 if hud.touch else 1.0); var z2 := maxf(z, (head - low) / (1.52 * tn2)); var y2 := clampf(y, head - 0.52 * z2 * tn2, maxf(low + z2 * tn2, head - 0.52 * z2 * tn2)) + (0.9 if hud.touch else 0.0); y = lerpf(y, y2, up_k); z = lerpf(z, z2, up_k)
	if court and boss.guest and not boss.on: z += 6.0; y += 2.0      # he reaches in: his hands and his face in the picture
	if hud.touch and mode == "play": y -= 0.9 if w.j else 1.3      # the thumbs cover the lower right corner: what matters stays above it
	if w.j and p.x < w.ARENA.position.x + 4 and mode == "play" and (pl.a or pl.aim):      # what he hangs on, or can take next, belongs in the picture
		var q: Vector2 = (pl.a if pl.a else pl.aim).p; var need := q.y + 1.3 - z * tan(deg_to_rad(18)); if need > y: var up := minf(need, maxf(y, p.y + z * 0.10)); z += clampf((need - up) / tan(deg_to_rad(18)), 0, 4.5); y = up
	if kind == "race":
		x += 1.6; z += 1.6; var d: float = race.lanes[1].pl.p.x - p.x; if absf(d) < 17 and race.lanes[1].time < 0: z += 2.2 * smoothstep(17, 6, absf(d)); x += clampf(d, -5, 5) * 0.22      # both in the picture while they are near
		if mode == "title": y -= 1.2; z += 3
		return _stay(_see(Vector3(x, y, z)))
	var ar := w.ARENA; arena_k = clampf((p.x - ar.position.x + 1) / 5.0, 0, 1) if not boss.on else 1.0
	if arena_k > 0:
		var bx := lerpf(p.x, boss.x, 0.42) if boss.hp > 0 else p.x; var gap := absf(p.x - boss.x); var near := smoothstep(6.5, 4.0, gap) * smoothstep(5.5, 3.0, p.y - ar.position.y) if boss.on and boss.hp > 0 else 0.0; var zz := lerpf(clampf(15.5 + gap * 0.44, 20.5, 32), 17.4, near); var asp := get_viewport().get_visible_rect().size.aspect(); var hw := zz * tan(deg_to_rad(18)) * asp
		if court and (boss.on or boss.hp <= 0): var ey: Vector3 = court.eye(p, func(q): return q * tan(deg_to_rad(18)) * asp); return _king_eye(ey, p)
		bx = clampf(bx, ar.position.x + hw - 3, ar.end.x - hw + 3) if hw * 2 < ar.size.x + 6 else ar.get_center().x; x = lerpf(x, bx, arena_k); y = lerpf(y, ar.position.y + 5.2 - 1.05 * near + (p.y - ar.position.y) * 0.22, arena_k); z = lerpf(z, zz, arena_k)
	if hud.touch and mode == "play": y -= arena_k * 0.9; z += 1.6 * arena_k; x += 1.6 * arena_k * clampf((x - ar.get_center().x) / 6.0, 0, 1) * 1.6
	z /= lerpf(1.0, mag, arena_k)
	if arena_k > 0:      # the floor and what runs along it is always in the picture, and so is he
		var low: float = ar.position.y - (1.9 if hud.touch else 1.1); var top: float = p.y + 4.7 + clampf(pl.v.y - 8.0, 0, 16) * 0.22; var tn := tan(deg_to_rad(18)); z = lerpf(z, maxf(z, (top - low) / 2.0 / tn), arena_k); y = lerpf(y, clampf(y, top - z * tn, low + z * tn), arena_k)
	return Vector3(x, y, z).lerp(_stay(_see(Vector3(x, y, z))), 1.0 - arena_k)
## the king's hall: the floor always, he always, and as much of the king as fits
func _king_eye(c: Vector3, p: Vector2) -> Vector3:
	if hud.touch and mode == "play": c.y -= 0.9; c.z += 1.0
	c.z /= mag; var tn := tan(deg_to_rad(18)); var low: float = w.ARENA.position.y - (3.2 if hud.touch else 1.6); var top := p.y + 5.0 + clampf(pl.v.y - 8.0, 0, 16) * 0.2; if top - low > 2 * c.z * tn: low = maxf(low, top - 2 * 39.0 * tn); c.z = maxf(c.z, (top - low) / 2.0 / tn)
	c.y = clampf(c.y, top - c.z * tn, low + c.z * tn) if top - c.z * tn < low + c.z * tn else top - c.z * tn; return c
## how near the eye goes: the numbers of the owner's guide
func _mag(real: float) -> void:
	final_t = maxf(0, final_t - real); fling_t = maxf(0, fling_t - real); if kind != "beast" or not prefs.zooms: mag = 1.0; return
	var to := 1.0; if final_t > 0: to = 1.12
	elif court and boss.on: to = 1.07 if boss.st == "stagger" else 0.95 if pl.a or fling_t > 0 or pl.zip_t > 0 else 1.0
	elif boss.on and boss.st == "stagger": to = 1.10
	elif boss.on and boss.st in ["charge", "tell_charge", "tell_turn"]: to = 0.85
	elif fling_t > 0 or pl.zip_t > 0: to = 0.88
	elif pl.a or w.ties.carry: to = 0.92
	elif boss.on and absf(pl.p.x - boss.x) < 5.0: to = 1.06
	mag = lerpf(mag, to, 1 - exp(-real * (1.8 if to > mag else 3.2)))
## the picture does not follow him into the depth: it stops a little below the lowest floor around him
func _stay(c: Vector3) -> Vector3:
	var low := INF
	for q in w.solids: if q.on and q.r.end.x > pl.p.x - 15 and q.r.position.x < pl.p.x + 19: low = minf(low, q.r.end.y)
	return c if low == INF else Vector3(c.x, maxf(c.y, low + 1.2), c.z)
## what his thread hangs from (or is about to) belongs in the picture, and so does he: further back when both do not fit
func _see(c: Vector3) -> Vector3:
	var a = pl.a if pl.a else (pl.aim if pl.aim and (pl.aim.zip or not pl.ground) else null); if a == null or a.foe or mode == "title": return c
	var low := 4.2 if hud.touch else 2.4; var span: float = a.p.y - pl.p.y + 1.6 + low; var k := 1.0 if pl.a else 0.6
	var z := maxf(c.z, minf(span / 2.0 / tan(deg_to_rad(18)), 34.0 if w.j else 29.0)); var h := z * tan(deg_to_rad(18)); var y := maxf(c.y, a.p.y + 1.6 - h); y = minf(y, pl.p.y - low + h)
	return Vector3(c.x, lerpf(c.y, y, k), lerpf(c.z, z, k))
func _thread_of(y, body, who, at: Vector2, dt: float, tone: Color, aim) -> float:
	var held = who.a.p if who.a else null; var slack := 0.0; var ten := 0.0
	if who.a: slack = maxf(0, who.length - at.distance_to(who.a.p)) * 0.6; ten = clampf(who.speed() / 22.0, 0.15, 1) if slack < 0.1 else 0.0
	y.tick(dt, w.time, Vector2(body.hand.x, body.hand.y), held, slack, ten, tone, aim, who.ripe() if who == pl and held != null else 0.0); return ten
## the beast in its hall, or wherever the journey shows it
func _beast(dt: float, f: float) -> void:
	var h = place.road.hunter(dt, pl.p) if place.road and not boss.on and (pl.p.x < 100) and mode == "play" else null; beast.deep = place.road.deep if h else 0.0; beast.size = 1.7 if h and beast.deep < -20 else 1.0
	if court:      # the king: on the way he hunts the train, else he is in his hall (asleep below its floor: not drawn)
		if h: beast.visible = true; beast.hunt(dt, w.time, h, beast.deep, w.j.hunter()[2] if beast.deep > -20 else 0.0, pl.p, w.j); return
		beast.grab = Vector3.ZERO; beast.visible = boss.st != "sleep" or pl.p.x > w.ARENA.position.x - 52
	if h: beast.tick(dt, w.time, h, h.x, [], [], f)
	else: beast.tick(dt, w.time, boss, lerpf(boss.px, boss.x, f), boss.waves, boss.bolts, f)
func _show(real: float, dt: float, f: float) -> void:
	var at := pl.prev.lerp(pl.p, f); if pl.a: _last_a = pl.a.p; _last_open = pl.a.run != 0
	var tone := Yarn.tone(pl.flow); weaver.tone = Color("FFD35C") if pl.id in ["counter", "sling", "break"] or pl.id in K.WOUND and pl.power >= 1 else tone; weaver.front = (1.45 if pl.ground else 2.1) if boss and boss.hp > 0 and boss.on and boss.body().grow(0.5).has_point(at) else 0.0
	if weaver is Hero: weaver.perch = mode == "title" and heaven == null; weaver.cheer = mode == "win" and win_t > 0.1
	weaver.tick(maxf(dt, 0.0005), w.time, heaven.stand_in(pl, dt) if heaven else pl, at); ghosts.tick(real if not paused else 0.0)
	var ten := _thread_of(thread, weaver, pl, at, dt, tone, pl.aim.p if pl.aim and mode == "play" and not pl.dead and pl.a == null and w.ties.carry == null else null)
	if cords: cords.px = cam.position.z * 2.0 * tan(deg_to_rad(18)) / 1080.0 * (1.25 if hud.touch else 1.0); cords.show_all(dt, w.time, w, pl, Vector2(weaver.hand.x, weaver.hand.y)); _taut(real)
	living.px = cam.position.z * 2.0 * tan(deg_to_rad(18)) / 1080.0 * (1.25 if hud.touch else 1.0); living.tick(dt, w.time, pl, weaver)
	if works: works.tick(dt, pl)
	place.tick(dt, w.time, pl.aim, pl.a, pl.p); if beast: _beast(dt, f)
	if pups: pups.me = at; pups.tick(dt, w.time, w.puppets, f)
	if strong: strong.me = at; strong.tick(dt, w.time, w.strong, f)
	if back_: back_.tick(dt, w.time, pl); wrists.tick(dt, w.time, w, pl, cords.px)
	if signs and signs.tick(dt, w.time, boss, pl, w, weaver.hand, tone) and mode == "play": sfx.play("glint", -6)
	if kind == "race":
		var q = race.lanes[1].pl; var hp: Vector2 = q.prev.lerp(q.p, f); hp.x -= 1.7 * (1.0 - smoothstep(0.0, 1.6, race.t)); if q.a: _his_a = q.a.p
		rival.tick(maxf(dt, 0.0005), w.time, q, hp); rival.position.z = -0.7; _thread_of(yarn2, rival, q, hp, dt, Color(0.55, 1.0, 0.6), null)
	place.follow(cam.position)
	marks.streaks = smears(); marks.tick(dt, real, cam.position, pl, at, tone, beast, boss); _breathe(dt); bits.tick(dt, Vector3(at.x, at.y, 0)); thread.px = cam.position.z * 2.0 * tan(deg_to_rad(18)) / 1080.0 * (1.25 if hud.touch else 1.0); yarn2.px = thread.px
	var on_way: float = absf(pl.v.x) if not (w.sky and w.sky.duel and w.sky.deep.on) else w.sky.deep.speed      # on the third side he runs into the picture, his own x stands still
	if pl.ground and on_way > 2: step_d += on_way * dt * (1.0 if on_way < 14.0 else 0.72); if step_d > 1.8: step_d = 0; sfx.play("step", -19, 1.0, 0.1)
	if boss and boss.on and boss.st == "charge" and dt > 0 and randf() < 0.6: bits.sparks(Vector2(boss.x - boss.face * 1.6, boss.y + 0.1), Vector2(-boss.face, 0.5), 2, 9); bits.dust(Vector2(boss.x - boss.face * 2.4, boss.y), 1, 2, 1.2)
	if mode in ["win", "over"]:
		if court and mode == "win" and win_t < 0.7 and win_t + real >= 0.7 and not eased: weaver.crown(prefs.crowns, true); sfx.play("glint", -4, 0.9); sfx.play("ui", -6, 1.4)      # his crown, in his size
		win_t += real
		if soak_ and win_t > 3.0 and menu.screen == "beastwin": print("soak: won, next"); menu.act("report"); menu.act("back"); menu.act("harder" if court and boss.grade < 2 else "beast"); return
		if menu.screen == "" and win_t > 1.0 and not after.is_valid():
			if mode == "win": menu.open("skywin" if heaven else "beastwin", false)
			elif not online() or match_over(): menu.open("result", false)
	var loud := 0.0 if paused else 0.4 if mode == "title" else 1.0; sfx.far = -14.0 if mode == "title" else 2.8 if heaven else 0.0; sfx.trim(-8.0 if heaven else sfx.TRIM)
	var gust: float = pl.speed() if not (w.sky and w.sky.duel and w.sky.deep.on) else maxf(pl.speed(), w.sky.deep.speed * (0.5 if w.sky.deep.k == "fly" else 0.8))
	sfx.level("gale", maxf(clampf((gust - 8) / 20, 0, 1), 0.7 * w.j.fast() if w.j and w.j.riding() else 0.0) * 0.55 * loud, real, 0.85 + gust * 0.016); sfx.level("hum", 0.0 if court and w.j else ten * 0.16 * loud if pl.a else clampf(absf(pl.line_v) / 22.0, 0.1, 1) * 0.30 * loud if pl.line else 0.0, real, 0.85 + 0.4 * ten + 0.3 * clampf(6 / maxf(pl.length, 2.6), 0, 1.6) + 0.35 * smoothstep(0.5, 0.85, pl.ripe())); var in_house: bool = court != null and w.j != null; sfx.level("place", 0.0 if in_house else 0.20, real); sfx.level("house", (0.75 if not paused else 0.15) if in_house else 0.0, real)      # 13.0: people sit there and wait
	if court and w.j and mode == "play" and not paused: rope_t -= real * (0.5 + ten); if pl.a and pl.speed() > 7.0 and rope_t < 0.0: rope_t = 0.8; sfx.play("creak", -17 + 5 * ten, 1.15 + 0.25 * ten)      # the rope he hangs on
	# the camera: soft, a little ahead of him, never shaking so much that he cannot be read
	if mode != "title" and not paused: lead = lerpf(lead, clampf(pl.v.x * 0.24, -5.5, 5.5) + pl.face * 1.3, 1 - exp(-real * 3.2))      # looking ahead goes softer than following: a short step back does not swing the whole town
	sfx.tick(real); if intro > 0 and not paused and curtain <= 0: _intro(real)
	if place.road: place.road.lit = pl.check
	_mag(real); var to := _open() if intro > 0 else _want(); var gap := Vector2(to.x - cp.x, to.y - cp.y); to.x = cp.x + signf(gap.x) * maxf(0, absf(gap.x) - 0.15); to.y = cp.y + signf(gap.y) * maxf(0, absf(gap.y) - 0.30)      # small steps do not move the eye
	var k := 1 - exp(-real * (6.5 if arena_k < 0.5 else 5.0)); if paused: k = 0
	cp.x = lerpf(cp.x, to.x, k); cp.y = lerpf(cp.y, to.y, 1 - exp(-real * 5.0) if not paused else 0.0); cp.z = lerpf(cp.z, to.z, 1 - exp(-real * (2.6 + 2.6 * up_k if kind != "duel" or to.z < cp.z else 6.0))); trauma = maxf(0, trauma - real * 1.9); push = push.lerp(Vector2.ZERO, 1 - exp(-13 * real)); var amp: float = prefs.shake / 8.0 * (0.3 if mode == "title" else 1.0); var s := trauma * trauma * 0.5 * amp; var tt := started * 31
	if heaven and mode == "play" and intro <= 0: var hh := cp.z * tan(deg_to_rad(18)); cp.y = clampf(cp.y, pl.p.y + 3.0 - hh, pl.p.y - 2.2 + hh)      # however fast it throws him: he stays in the picture
	cam.position = cp + Vector3(sin(tt * 1.1) * s + push.x * amp, cos(tt * 1.37) * s + push.y * amp, 0); cam.rotation = Vector3(-0.035, 0, sin(tt * 0.9) * s * 0.018)
	if warm_n > 0:      # everything is drawn once behind the curtain, so that nothing stands still later
		var n := 8 - warm_n; var hx: float = w.ARENA.position.x + 24; var c := Vector2(hx, 10) if kind == "beast" else pl.p; if kind == "beast": cam.position = Vector3([hx, -560, hx + 18, 60, -150, 165, 262, 395][clampi(n, 0, 7)], [12, -34, 12, -48, -56, 10, 11, 14][clampi(n, 0, 7)], 34)
		if kind == "beast": c = Vector2(cam.position.x, cam.position.y - 2.0)      # and lit once by a blow: a lamp that goes on needs its own programs for all that stands around it
		bits.sparks(c, Vector2.UP, 3, 4); bits.dust(c, 2, 2, 1); bits.bits(c, 2, 3); bits.ring(c, 2); bits.flash(c, 2); marks.blink_t = 0.0; marks.light(c, Color.WHITE, 0.5); marks.blink.visible = true; marks.blink.light_energy = 0.5; marks.blink.omni_range = 90.0; marks.debris(c, 1, 3)
		if heaven: c = heaven.behind(n); bits.arc(c, Vector2.RIGHT, 2.0, Color.WHITE); bits.ring(c, 2); marks.blink.position = Vector3(c.x, c.y, 2.0); marks.blink.visible = n % 3 != 1; marks.blink.light_energy = 0.5      # with the lamp and without it: two programs
		if kind != "race" and warm_n == 1: marks.clear()
		if kind != "race": _all_out()
	if zoom > 0: cam.position = Vector3(boss.x, boss.y + 2.4, zoom) if look == "beast" else Vector3(at.x, at.y + 0.2, zoom)
	if heaven: heaven.film(cam, real)

## behind the curtain everybody comes out once: a body that is drawn for the first time while he plays stops the picture (the king 0.8 s, a puppet 0.5 s on this processor)
var _out := []; var _one := []
func _all_out() -> void:
	var at := cam.position
	for r in [place if heaven else null, beast, pups, strong, wrists, signs, back_, ghosts, weaver, living, cords, thread, marks, bits, works, art.cine if art else null]:
		if r == null: continue
		var all: Array = r.find_children("*", "MeshInstance3D", true, false); if r is MeshInstance3D: all.append(r)
		for n in all:      # signs, blade, threads: nothing is in them yet, one small corner far behind
			if n.mesh is ImmediateMesh and n.mesh.get_surface_count() == 0: n.mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES); for q in [Vector3(0, 0, -20), Vector3(0.1, 0, -20), Vector3(0, 0.1, -20)]: n.mesh.surface_set_color(Color(0, 0, 0, 0.01)); n.mesh.surface_set_uv(Vector2.ZERO); n.mesh.surface_add_vertex(Vector3(at.x, at.y, 0) - n.global_position + q)
			if n.mesh is ImmediateMesh and n.mesh.get_surface_count() == 0: n.mesh.surface_end()
		for n in r.find_children("*", "Node3D", true, false): if not n.visible: _out.append(n); n.visible = true
	if art and art.cine and art.cine.has_method("first"): art.cine.first(Vector3(at.x, at.y, -20))
	if heaven:
		weaver.position = Vector3(at.x + 2.0, at.y - 3.0, 0)
		for n in find_children("*", "MultiMeshInstance3D", true, false):      # a crowd of which nobody is there yet is not drawn: one of each comes out
			var mm: MultiMesh = n.multimesh; if mm.visible_instance_count == 0 and mm.instance_count > 0: mm.set_instance_transform(0, Transform3D(Basis.IDENTITY, Vector3(at.x + 1.0, at.y, -6) - n.global_position)); mm.visible_instance_count = 1; _one.append(mm)
		return
	if court and beast.chest: beast.position = Vector3(at.x - beast.chest.position.x, at.y - 3.0 - beast.chest.position.y, 0)
	weaver.position = Vector3(at.x + 2.0, at.y - 3.0, 0)
	if art and art.cine and art.cine.get("ropes"): art.cine.ropes.position = Vector3(at.x - 4.0 - w.stays.list[0].x, at.y - 6.0 - w.stays.list[0].y0, 0)
	if pups: pups.position = Vector3(at.x + 646.0, at.y + 26.0, 3)
	if strong: strong.position = Vector3(at.x + 646.0, at.y + 26.0, 3)
func _all_back() -> void:
	if art and art.cine and art.cine.get("ropes"): art.cine.ropes.position = Vector3.ZERO
	for n in _out: if is_instance_valid(n): n.visible = false
	for mm in _one: mm.visible_instance_count = 0
	if art and art.cine and art.cine.get("word"): art.cine.word_t = 9.0; art.cine.word.visible = false
	_one.clear(); marks.blink.omni_range = 11.0; _out.clear(); if beast and court: beast.position = Vector3.ZERO
	if pups: pups.position = Vector3.ZERO
	if strong: strong.position = Vector3.ZERO
## what the picture costs, from all to little: [points, soft light, smoothing of edges, shadow map (0 = none)]
const COST := [[1.0, true, Viewport.MSAA_4X, 4096], [1.0, true, Viewport.MSAA_2X, 2048], [0.85, true, Viewport.MSAA_2X, 2048], [0.8, false, Viewport.MSAA_2X, 1024], [0.8, false, Viewport.MSAA_DISABLED, 1024], [0.75, false, Viewport.MSAA_DISABLED, 0]]      # 13.0: never under three quarters: below that everything that moves is a smear
func dress() -> void: level = [2 if hud_big() else 1, 5, 3, 1, 0][prefs.look]; slow_t = 0; _paint()
func _paint() -> void:
	var c: Array = COST[level]; var v := get_viewport(); v.scaling_3d_scale = c[0]; v.msaa_3d = c[2]; if c[3] > 0: RenderingServer.directional_shadow_atlas_set_size(c[3], true)
	if art and art.cine and art.cine.has_method("tier"): art.cine.tier(level)
	if place: place.env.glow_enabled = c[1]; place.key.shadow_enabled = c[3] > 0; place.env.ssao_enabled = level == 0
	if marks: marks.hot_air = level <= 1; marks.mote.visible = level <= 3
## AUTO: the picture gives way before the game does. Only looks.
func _ease(real_: float) -> void:
	if prefs.look != 0 or shot_dir != "" or perf > 0 or started < 3.0 or level >= COST.size() - 1: return
	if real_ > 0.021: slow_t += real_
	else: slow_t = maxf(0, slow_t - real_ * 0.7)
	if slow_t > 1.6: slow_t = 0; level += 1; _paint()
func say_state() -> void:      # --bot : one line a second for the online test
	var line := JSON.stringify({"who": "host" if args.has("--host") else "guest", "mode": mode, "round": round_, "score": score, "t": snappedf(race.t, 0.01) if race else 0, "track": race.seed_ if race else 0, "x": int(pl.p.x), "his": int(race.lanes[1].pl.p.x) if race else 0, "times": [race.lanes[0].time, race.lanes[1].time] if race else [], "room": room.state if room else "none", "rtt": snappedf(room.rtt, 0.001) if room else 0, "delay": snappedf(friend.delay, 0.001) if friend else 0, "screen": menu.screen, "bytes": room.lines.reduce(func(a, l): return a + l.bytes, 0) if room else 0, "why": gone_why, "hold": race.hold if race else false}); print("NET ", line)
func _measure() -> void:      # --auto --boss --perf=300 : the pilot plays, every frame is the same 1/60 s of play, only how long it takes to draw differs
	var now := Time.get_ticks_usec(); if frames > 40: frame_ms.append((now - perf_at) / 1000.0)
	perf_at = now; if frame_ms.size() < perf: return
	if watch: watch.say()
	print("slow frames ", range(frame_ms.size()).filter(func(q): return frame_ms[q] > 75).map(func(q): return [q + 41, int(frame_ms[q])]), " ", ", ".join(perf_ev))
	var l := frame_ms.duplicate(); l.sort(); var n := l.size(); print("perf %s level %d %s: median %.1f mean %.1f p95 %.1f p99 %.1f worst %.1f ms, %d frames, calls %d tris %d" % [get_viewport().get_visible_rect().size, level, "beast" if from > 0 else "way", l[n / 2], l.reduce(func(a, b): return a + b, 0.0) / n, l[int(n * 0.95)], l[int(n * 0.99)], l[-1], n, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)]); get_tree().quit()
func _shoot() -> void:      # --auto --shots=DIR --at=1.5,3 : the pilot plays, pictures at those seconds (every frame is 1/60 s, however slow the machine)
	var th := _arg("--then=", "").split(":"); if th.size() == 2 and frames == int(float(th[1]) * 60): (pause() if th[0] == "pause" else menu.act("moves") if th[0] in ["moves2", "moves3"] else menu.open(th[0])); if th[0] in ["moves2", "moves3"]: menu.act("page")
	if th.size() == 2 and th[0] == "moves3" and frames == int(float(th[1]) * 60): menu.act("page")
	if th.size() == 2 and frames == int(float(th[1]) * 60): paused = true      # a screen over a running fight
	var t := frames / 60.0; var near := false; for q in shots: near = near or absf(q - t) < 0.09
	get_viewport().disable_3d = not near      # only the pictures cost anything
	for q in shots.keys(): if t >= q: shots.erase(q); await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("%s/s_%06.2f.png" % [shot_dir, q]); await _bare(q); print("shot %.2f %s x %.0f %s" % [q, mode, pl.p.x, "hp %d hearts %d %s" % [boss.hp, pl.hearts, boss.st] if boss else "t %.1f rival %.0f" % [race.t, race.lanes[1].pl.p.x]], " calls ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	if shots.is_empty(): get_tree().quit()
## --mask: the same picture once more without him (tools/pop.py measures how well he stands off from what is behind him)
func _bare(q: float) -> void:
	if not args.has("--mask"): return
	var on: Vector2 = hud.on_screen(Vector3(pl.p.x, pl.p.y, 0)); var at_ := "%06.2f_%d_%d" % [q, on.x, on.y]; get_tree().paused = true; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("%s/a_%s.png" % [shot_dir, at_]); weaver.visible = false; await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/b_%s.png" % [shot_dir, at_]); weaver.visible = true; get_tree().paused = false
