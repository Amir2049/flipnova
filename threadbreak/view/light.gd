extends RefCounted
# THE LIGHT OF PAINT: one painted day from the first roof to the last rope. Morning over the town, noon on the train, the glow of the workshop, dusk behind the stage, and in the hall two lamps in the dark: one on the king, one on him. What the fight does to the king reddens the air; when he falls the morning comes in.
# One set of values for everything (shader_globals in project.godot, shaders/paint.gdshaderinc), so nothing in the picture can be lit by another sun. Only looks. Few pigments, the same everywhere: indigo in the shade, gold in the light, vermilion for the king and the scarf, cyan for the thread alone.
const DAY := {
	"roofs": {"shade": "46599E", "bounce": "9A6250", "haze": "9DBDC4", "low": "FFC892", "sunny": "FFD594", "night": "261F3C", "tilt": Vector2(-30, 54), "power": 1.18, "air": Vector3(0.85, 0, 0), "high": "2C74A2", "mid": "8AC2C6", "sky": "FFCB92", "disc": "FFF0C4", "far": "93B2BA", "near": "6B8FA0", "lamp": "FFE2A0", "line": "1B1638", "beam": 0.30},
	"train": {"shade": "4C66A8", "bounce": "96705C", "haze": "A9CBC8", "low": "FFD6A0", "sunny": "FFE0A6", "night": "261F3C", "tilt": Vector2(-38, 46), "power": 1.18, "air": Vector3(1.0, 0, 0), "high": "3183B0", "mid": "9FD2CC", "sky": "FFDDA6", "disc": "FFF5D2", "far": "A3C4C2", "near": "7C9DA8", "lamp": "FFE2A0", "line": "1B1638", "beam": 0.26},
	"yard": {"shade": "47509A", "bounce": "9C5848", "haze": "B3AFC2", "low": "DDBFA8", "sunny": "FFC070", "night": "241830", "tilt": Vector2(-34, 50), "power": 1.12, "air": Vector3(0.35, 0.40, 0), "high": "3C6690", "mid": "B49A9C", "sky": "FFB467", "disc": "FFE3A6", "far": "B0A6B6", "near": "8F88A4", "lamp": "FFD388", "line": "1C1230", "beam": 0.34},
	"fire": {"shade": "3E2F66", "bounce": "7E4644", "haze": "6E5668", "low": "9A6660", "sunny": "FF9C54", "night": "1C1024", "tilt": Vector2(-40, 40), "power": 0.86, "air": Vector3(0, 0.2, 0), "high": "2A2244", "mid": "7A3C44", "sky": "B87A66", "disc": "FFC070", "far": "76566A", "near": "4A2E48", "lamp": "FFB860", "line": "160C22", "beam": 0.20},
	"stage": {"shade": "2F4A80", "bounce": "6C4038", "haze": "3C6470", "low": "93926E", "sunny": "FFD28C", "night": "141430", "tilt": Vector2(-42, 40), "power": 1.34, "air": Vector3(0, 0.86, 0), "high": "152C48", "mid": "2F5E6C", "sky": "87957C", "disc": "FFE6A8", "far": "3F6470", "near": "294656", "lamp": "FFD388", "line": "FFE9BE", "beam": 0.42},
	"still": {"shade": "283C74", "bounce": "5A3440", "haze": "33486A", "low": "5E5A70", "sunny": "FFCE8E", "night": "10102A", "tilt": Vector2(-50, 24), "power": 1.25, "air": Vector3(0, 0, 0.8), "high": "121C3C", "mid": "27406A", "sky": "4A5A78", "disc": "F6D492", "far": "2C4262", "near": "1C2C4C", "lamp": "FFC878", "line": "FFE9BE", "beam": 0.30},
	"hall": {"shade": "34427E", "bounce": "8A4436", "haze": "33305E", "low": "6A3A5C", "sunny": "FFE0A0", "night": "120E28", "tilt": Vector2(-44, 26), "power": 1.50, "air": Vector3(0, 0, 0.92), "high": "14153A", "mid": "2C2A5C", "sky": "5C3A66", "disc": "F2B842", "far": "34315E", "near": "211E44", "lamp": "FFC878", "line": "FFE9BE", "beam": 0.42},
	"hall2": {"shade": "3E3676", "bounce": "A8402C", "haze": "4A2850", "low": "96383E", "sunny": "FFCF88", "night": "160A20", "tilt": Vector2(-42, 30), "power": 1.50, "air": Vector3(0, 0, 0.88), "high": "1C1034", "mid": "4C2248", "sky": "94384A", "disc": "F08E3C", "far": "4E2A50", "near": "301838", "lamp": "FFB860", "line": "FFE9BE", "beam": 0.46},
	"hall3": {"shade": "42306A", "bounce": "C83E22", "haze": "642838", "low": "C84A2C", "sunny": "FFB870", "night": "180818", "tilt": Vector2(-38, 34), "power": 1.52, "air": Vector3(0, 0, 0.84), "high": "240C28", "mid": "742636", "sky": "D8542E", "disc": "FFB04A", "far": "6A2A3A", "near": "40162A", "lamp": "FFA850", "line": "FFE9BE", "beam": 0.52},
	"dawn": {"shade": "5A72B4", "bounce": "B0785E", "haze": "B8CCC8", "low": "FFD9A2", "sunny": "FFE6B0", "night": "2A2438", "tilt": Vector2(-34, 50), "power": 1.25, "air": Vector3(0, 0.45, 0), "high": "3C8EB8", "mid": "BCDCCE", "sky": "FFDCA0", "disc": "FFF6D6", "far": "B4C8C0", "near": "8CA4A8", "lamp": "FFE2A0", "line": "1B1638", "beam": 0.55}}
## THE STOLEN SKY (6.0): the same painted light, another day. Nothing brown: violet and turquoise in the shade, rose, peach and gold in the light. From dusk through the deepest night to the morning
const SKY_DAY := {
	"dusk": {"shade": "5A5BD0", "bounce": "B45C9C", "haze": "F29AB4", "low": "FF9E9A", "sunny": "FFD9A8", "night": "221A5C", "tilt": Vector2(-34, 48), "power": 1.22, "air": Vector3(0, 0, 0), "high": "171A63", "mid": "D65C9C", "sky": "FF9C86", "disc": "FFF0C8", "far": "6A3FAE", "near": "8A4DB4", "lamp": "FFD98A", "line": "1A1248", "beam": 0.3},
	"stars": {"shade": "4B5BD2", "bounce": "8A4FB0", "haze": "8F86E8", "low": "FF8FC0", "sunny": "FFE3BC", "night": "1A1A60", "tilt": Vector2(-36, 46), "power": 1.20, "air": Vector3(0, 0, 0), "high": "10135A", "mid": "8E4FC8", "sky": "FF8DB4", "disc": "FFF2D4", "far": "3A3BB4", "near": "5A46BC", "lamp": "FFD98A", "line": "120E44", "beam": 0.3},
	"deep": {"shade": "3E63D4", "bounce": "2E8FA8", "haze": "5FA8E8", "low": "62D8DC", "sunny": "EAF4FF", "night": "101C5C", "tilt": Vector2(-38, 44), "power": 1.20, "air": Vector3(0, 0, 0), "high": "0C1454", "mid": "2C6CD0", "sky": "6EDCD6", "disc": "F2FFF4", "far": "2446B0", "near": "2F62C0", "lamp": "BFF6E8", "line": "0C1040", "beam": 0.3},
	"storm": {"shade": "5A48C0", "bounce": "A83C90", "haze": "C060C8", "low": "FF6AA8", "sunny": "FFD0C0", "night": "1C1050", "tilt": Vector2(-34, 50), "power": 1.18, "air": Vector3(0, 0, 0), "high": "1A0F52", "mid": "9A38B0", "sky": "FF6C96", "disc": "FFE0B8", "far": "4A2C9C", "near": "6A34A4", "lamp": "FFC48A", "line": "140A3C", "beam": 0.3},
	"heart": {"shade": "6A6ADA", "bounce": "D078A0", "haze": "FFB8A8", "low": "FFC08A", "sunny": "FFE6B4", "night": "241E64", "tilt": Vector2(-36, 40), "power": 1.25, "air": Vector3(0, 0, 0), "high": "2430A0", "mid": "C86CC8", "sky": "FFB47C", "disc": "FFF6D0", "far": "6E58D0", "near": "9A66CC", "lamp": "FFE2A0", "line": "1A1450", "beam": 0.3},
	"free": {"shade": "6A86E8", "bounce": "F0A0B0", "haze": "FFD8C0", "low": "FFDCA0", "sunny": "FFF0C8", "night": "2C2C74", "tilt": Vector2(-36, 40), "power": 1.35, "air": Vector3(0, 0, 0), "high": "3C5CE0", "mid": "F08CC8", "sky": "FFD08C", "disc": "FFFBE4", "far": "7C8CF0", "near": "C08CE0", "lamp": "FFF0B8", "line": "1E1860", "beam": 0.4}}
const SKY_WAY := [[20.0, "dusk"], [90.0, "stars"], [178.0, "stars"], [250.0, "deep"], [372.0, "deep"], [396.0, "storm"], [440.0, "storm"], [462.0, "deep"], [585.0, "deep"], [612.0, "storm"], [668.0, "storm"], [700.0, "deep"], [800.0, "stars"], [905.0, "dusk"], [1000.0, "heart"]]
const LIN := ["shade", "bounce", "haze", "low", "sunny", "night"]; const SKY := {"high": "high", "mid": "mid", "low_": "sky", "disc": "disc", "far": "far", "near": "near", "lamp": "lamp"}
var now := {}; var said := {}; var place; var sky: ShaderMaterial; var w; var time := 0.0; var king := Vector4(0, 0, 14, 0); var me := Vector4(0, 0, 4, 0); var fall := 0.0; var beam := 0.3
func setup(p, sky_m: ShaderMaterial) -> void: place = p; sky = sky_m; w = p.w
## which light is where: from, name. Between two of them one goes over into the other
func _way() -> Array:
	var a: float = w.ARENA.position.x; if not w.j: return [[a, "hall"]]
	var X: Array = [[-236.0, "roofs"], [-196.0, "train"], [-66.0, "train"], [-34.0, "yard"], [80.0, "yard"], [93.0, "fire"], [104.0, "fire"], [132.0, "stage"]]; if w.stage and w.stage.on: X += [[a - 74.0, "stage"], [a - 50.0, "still"], [a - 30.0, "still"], [a - 4.0, "hall"]]
	else: X += [[a - 6.0, "hall"]]
	return X
static func mix(a: Dictionary, b: Dictionary, u: float) -> Dictionary:
	if u <= 0.0: return a
	var o := {}; for k in a: var x = a[k]; var y = b[k]; o[k] = _c(x).lerp(_c(y), u) if x is String or x is Color else lerp(x, y, u)
	return o
static func _c(v) -> Color: return Color(v) if v is String else v
var way_ := []
func at(x: float, cut: int, won: bool, dt: float) -> Dictionary:
	if way_.is_empty(): way_ = SKY_WAY if w.sky else _way()
	var D: Dictionary = SKY_DAY if w.sky else DAY; var d: Dictionary = D[way_[0][1]]
	for i in way_.size():
		if x < way_[i][0]: if i > 0: d = mix(D[way_[i - 1][1]], D[way_[i][1]], smoothstep(way_[i - 1][0], way_[i][0], x))
		if x < way_[i][0]: break
		d = D[way_[i][1]]
	if w.sky: fall = move_toward(fall, 1.0 if w.sky.over else 0.0, dt * 0.5 if w.sky.over else 9.0); return mix(d, D.free, smoothstep(0, 1, fall))
	var goal := float(cut) if not won else 3.0; fall = move_toward(fall, goal, dt * 0.55) if dt < 0.5 and goal >= fall else goal      # it only goes on by itself; back is another fight, and that begins in its own light
	if x > w.ARENA.position.x - 8 and fall > 0.0: var names := ["hall", "hall2", "hall3", "dawn"]; var i := int(fall); d = DAY[names[i]] if i >= 3 else mix(DAY[names[i]], DAY[names[i + 1]], smoothstep(0, 1, fall - i))
	return d
func _say(k: String, v) -> void:
	if said.get(k) != null and (v is Vector3 or v is Vector4) and (said[k] - v).length_squared() < 1e-9: return
	said[k] = v; RenderingServer.global_shader_parameter_set(k, v)
## once a frame. who = where he is, his king with the reach of his lamp (w = 0: no lamp)
func tick(dt: float, x: float, cut: int, won: bool, on_king: Vector4, on_me: Vector4) -> void:
	time += dt; now = at(x, cut, won, dt); beam = now.beam
	for k in LIN: var c := _c(now[k]).srgb_to_linear(); _say("pl_" + k, Vector3(c.r, c.g, c.b))
	for k in SKY: var c := _c(now[SKY[k]]); if said.get("s" + k) != c: said["s" + k] = c; sky.set_shader_parameter(k, c)
	var u := 1.0 if dt >= 0.5 else 1.0 - exp(-dt * 5.0); king = king.lerp(on_king, u); me = me.lerp(on_me, 1.0 if dt >= 0.5 else 1.0 - exp(-dt * 9.0)); _say("pl_king", king); _say("pl_me", me); _say("pl_air", Vector4(now.air.x, now.air.y, now.air.z, fmod(time, 900.0)))
	place.key.rotation_degrees = Vector3(now.tilt.x, now.tilt.y, 0); place.key.light_color = _c(now.sunny); place.key.light_energy = now.power; _say("pl_toward", place.key.global_basis.z)
