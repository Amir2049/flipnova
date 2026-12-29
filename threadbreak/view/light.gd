extends RefCounted
# THE LIGHT OF PAINT: one painted day from the first roof to the last rope. Morning over the town, noon on the train, the glow of the workshop, dusk behind the stage, and in the hall two lamps in the dark: one on the king, one on him. What the fight does to the king reddens the air; when he falls the morning comes in.
# One set of values for everything (shader_globals in project.godot, shaders/paint.gdshaderinc), so nothing in the picture can be lit by another sun. Only looks. Few pigments, the same everywhere: indigo in the shade, gold in the light, vermilion for the king and the scarf, cyan for the thread alone.
const DAY := {
	"roofs": {"shade": "4B58C0", "bounce": "B060A8", "haze": "A8C0F0", "low": "FFA8B8", "sunny": "FFDFC0", "night": "221C58", "tilt": Vector2(-30, 54), "power": 1.18, "air": Vector3(0.85, 0, 0), "high": "2560C0", "mid": "7CC4EC", "sky": "FFB0C0", "disc": "FFF4D8", "far": "8CA8E8", "near": "7480CC", "lamp": "FFE2A0", "line": "1A1450", "beam": 0.30},
	"train": {"shade": "4A66CC", "bounce": "B068B4", "haze": "A4D4F0", "low": "FFB8C4", "sunny": "FFE6CC", "night": "221C58", "tilt": Vector2(-38, 46), "power": 1.18, "air": Vector3(1.0, 0, 0), "high": "1E78D0", "mid": "84D8EC", "sky": "FFC4C8", "disc": "FFF8E0", "far": "94C0F0", "near": "7898DC", "lamp": "FFE2A0", "line": "1A1450", "beam": 0.26},
	"yard": {"shade": "4C48B8", "bounce": "B8509C", "haze": "C0A4E8", "low": "FF9CB0", "sunny": "FFD0A8", "night": "24185C", "tilt": Vector2(-34, 50), "power": 1.12, "air": Vector3(0.35, 0.40, 0), "high": "4048B0", "mid": "B07CDC", "sky": "FF9CA8", "disc": "FFECC0", "far": "A888E0", "near": "8C70CC", "lamp": "FFD388", "line": "1C1250", "beam": 0.34},
	"fire": {"shade": "4A2C90", "bounce": "B03C80", "haze": "9A4C98", "low": "E8608C", "sunny": "FFAC78", "night": "1E1048", "tilt": Vector2(-40, 40), "power": 0.86, "air": Vector3(0, 0.2, 0), "high": "2C1C70", "mid": "8C3490", "sky": "E86090", "disc": "FFD08C", "far": "843C94", "near": "542C80", "lamp": "FFB860", "line": "180C38", "beam": 0.20},
	"stage": {"shade": "3048A8", "bounce": "7C3C98", "haze": "3C74B0", "low": "6CB0C0", "sunny": "FFE0B4", "night": "14144C", "tilt": Vector2(-42, 40), "power": 1.34, "air": Vector3(0, 0.86, 0), "high": "161C68", "mid": "2C6CB0", "sky": "78B8C8", "disc": "FFEEC0", "far": "3C68B0", "near": "2C4890", "lamp": "FFD388", "line": "FFE9BE", "beam": 0.42},
	"still": {"shade": "2C3C9C", "bounce": "683488", "haze": "384C98", "low": "6C60A8", "sunny": "FFDCB0", "night": "101048", "tilt": Vector2(-50, 24), "power": 1.25, "air": Vector3(0, 0, 0.8), "high": "121458", "mid": "2C4C9C", "sky": "586CB0", "disc": "F8E0B0", "far": "304C98", "near": "203478", "lamp": "FFC878", "line": "FFE9BE", "beam": 0.30},
	"hall": {"shade": "3840A4", "bounce": "9A3C8C", "haze": "3C3490", "low": "8C3C90", "sunny": "FFE6BC", "night": "120E44", "tilt": Vector2(-44, 26), "power": 1.50, "air": Vector3(0, 0, 0.92), "high": "14125C", "mid": "342C90", "sky": "783C9C", "disc": "FFD060", "far": "3C3494", "near": "26206C", "lamp": "FFC878", "line": "FFE9BE", "beam": 0.42},
	"hall2": {"shade": "44369C", "bounce": "B83878", "haze": "582888", "low": "B43880", "sunny": "FFD8A8", "night": "180A40", "tilt": Vector2(-42, 30), "power": 1.50, "air": Vector3(0, 0, 0.88), "high": "1E1058", "mid": "5C2488", "sky": "B43C80", "disc": "FFA070", "far": "5C2C88", "near": "381C64", "lamp": "FFB860", "line": "FFE9BE", "beam": 0.46},
	"hall3": {"shade": "4C3090", "bounce": "D83860", "haze": "802868", "low": "E84870", "sunny": "FFC090", "night": "1C0838", "tilt": Vector2(-38, 34), "power": 1.52, "air": Vector3(0, 0, 0.84), "high": "2C0C50", "mid": "8C2468", "sky": "F0506C", "disc": "FFC080", "far": "802C6C", "near": "4C1850", "lamp": "FFA850", "line": "FFE9BE", "beam": 0.52},
	"dawn": {"shade": "6078D8", "bounce": "D080B0", "haze": "C0D4F8", "low": "FFC8C8", "sunny": "FFECC8", "night": "2A2468", "tilt": Vector2(-34, 50), "power": 1.25, "air": Vector3(0, 0.45, 0), "high": "3890E0", "mid": "A8E0F0", "sky": "FFC8C8", "disc": "FFFAE4", "far": "B0C8F4", "near": "90A0E0", "lamp": "FFE2A0", "line": "1A1450", "beam": 0.55}}
## THE STOLEN SKY (6.0): the same painted light, another day. Nothing brown: violet and turquoise in the shade, rose, peach and gold in the light. From dusk through the deepest night to the morning
const SKY_DAY := {
	"dusk": {"shade": "5A5BD0", "bounce": "B45C9C", "haze": "F29AB4", "low": "FF9E9A", "sunny": "FFD9A8", "night": "221A5C", "tilt": Vector2(-34, 48), "power": 1.22, "air": Vector3(0, 0, 0), "high": "171A63", "mid": "D65C9C", "sky": "FF9C86", "disc": "FFF0C8", "far": "6A3FAE", "near": "8A4DB4", "lamp": "FFD98A", "line": "1A1248", "beam": 0.3},
	"stars": {"shade": "4B5BD2", "bounce": "8A4FB0", "haze": "8F86E8", "low": "FF8FC0", "sunny": "FFE3BC", "night": "1A1A60", "tilt": Vector2(-36, 46), "power": 1.20, "air": Vector3(0, 0, 0), "high": "10135A", "mid": "8E4FC8", "sky": "FF8DB4", "disc": "FFF2D4", "far": "3A3BB4", "near": "5A46BC", "lamp": "FFD98A", "line": "120E44", "beam": 0.3},
	"deep": {"shade": "3E63D4", "bounce": "2E8FA8", "haze": "5FA8E8", "low": "62D8DC", "sunny": "EAF4FF", "night": "101C5C", "tilt": Vector2(-38, 44), "power": 1.20, "air": Vector3(0, 0, 0), "high": "0C1454", "mid": "2C6CD0", "sky": "6EDCD6", "disc": "F2FFF4", "far": "2446B0", "near": "2F62C0", "lamp": "BFF6E8", "line": "0C1040", "beam": 0.3},
	"storm": {"shade": "5A48C0", "bounce": "A83C90", "haze": "C060C8", "low": "FF6AA8", "sunny": "FFD0C0", "night": "1C1050", "tilt": Vector2(-34, 50), "power": 1.18, "air": Vector3(0, 0, 0), "high": "1A0F52", "mid": "9A38B0", "sky": "FF6C96", "disc": "FFE0B8", "far": "4A2C9C", "near": "6A34A4", "lamp": "FFC48A", "line": "140A3C", "beam": 0.3},
	"heart": {"shade": "6A6ADA", "bounce": "D078A0", "haze": "FFB8A8", "low": "FFC08A", "sunny": "FFE6B4", "night": "241E64", "tilt": Vector2(-36, 40), "power": 1.25, "air": Vector3(0, 0, 0), "high": "2430A0", "mid": "C86CC8", "sky": "FFB47C", "disc": "FFF6D0", "far": "6E58D0", "near": "9A66CC", "lamp": "FFE2A0", "line": "1A1450", "beam": 0.3},
	"free": {"shade": "6A86E8", "bounce": "F0A0B0", "haze": "FFD8C0", "low": "FFDCA0", "sunny": "FFF0C8", "night": "2C2C74", "tilt": Vector2(-36, 40), "power": 1.35, "air": Vector3(0, 0, 0), "high": "3C5CE0", "mid": "F08CC8", "sky": "FFD08C", "disc": "FFFBE4", "far": "7C8CF0", "near": "C08CE0", "lamp": "FFF0B8", "line": "1E1860", "beam": 0.4}}
const SKY_WAY := [[20.0, "dusk"], [90.0, "stars"], [178.0, "stars"], [250.0, "deep"], [372.0, "deep"], [396.0, "storm"], [440.0, "storm"], [462.0, "deep"], [585.0, "deep"], [612.0, "storm"], [668.0, "storm"], [700.0, "deep"], [800.0, "stars"], [905.0, "dusk"], [1000.0, "heart"]]
## BURN HIS FLEET (7.0): fire is orange, so the night round it is blue, violet and turquoise, never another orange. At the end the morning of the sky
const WAR_DAY := {
	"dusk": {"shade": "4A56C8", "bounce": "9A3C90", "haze": "7C74DC", "low": "FF7E9A", "sunny": "FFD8B8", "night": "161450", "tilt": Vector2(-34, 44), "power": 1.20, "air": Vector3(0, 0, 0), "high": "0E0F4A", "mid": "5A3AB4", "sky": "FF7C8C", "disc": "FFF0D0", "far": "3430A0", "near": "4A38A8", "lamp": "FFD08A", "line": "100C3C", "beam": 0.3},
	"teal": {"shade": "3A5CC8", "bounce": "6A3CA0", "haze": "4E8CD8", "low": "6CD8DC", "sunny": "FFE8D0", "night": "0E1650", "tilt": Vector2(-38, 46), "power": 1.20, "air": Vector3(0, 0, 0), "high": "0A1048", "mid": "2A58BC", "sky": "5CC8D8", "disc": "F4FFF0", "far": "2040A0", "near": "2C54B0", "lamp": "FFD69A", "line": "0A0E3C", "beam": 0.3},
	"fire": {"shade": "4E3CB4", "bounce": "E0486C", "haze": "8C48C0", "low": "FF6C7C", "sunny": "FFC8A0", "night": "160C44", "tilt": Vector2(-30, 52), "power": 1.22, "air": Vector3(0, 0, 0), "high": "120A42", "mid": "6C2CA4", "sky": "FF5C84", "disc": "FFDCB0", "far": "3A2090", "near": "562898", "lamp": "FFB870", "line": "100830", "beam": 0.3},
	"high": {"shade": "3E50C4", "bounce": "7C3CA0", "haze": "5C6CD8", "low": "8CA0FF", "sunny": "F0E8FF", "night": "0C1048", "tilt": Vector2(-40, 40), "power": 1.18, "air": Vector3(0, 0, 0), "high": "080A3C", "mid": "2E38A8", "sky": "8C7CE8", "disc": "FFFFFF", "far": "202490", "near": "3038A0", "lamp": "FFD69A", "line": "080A34", "beam": 0.3},
	"crown": {"shade": "4C44C0", "bounce": "B83C84", "haze": "8858CC", "low": "FF78A8", "sunny": "FFDCB4", "night": "140E4C", "tilt": Vector2(-34, 46), "power": 1.24, "air": Vector3(0, 0, 0), "high": "100C48", "mid": "5C30B0", "sky": "FF709C", "disc": "FFE8B8", "far": "34249C", "near": "5030A8", "lamp": "FFC878", "line": "100A38", "beam": 0.3},
	"free": SKY_DAY.free}
const WAR_WAY := [[60.0, "dusk"], [130.0, "dusk"], [180.0, "teal"], [262.0, "teal"], [292.0, "fire"], [404.0, "fire"], [436.0, "high"], [480.0, "high"], [518.0, "crown"]]
## THE DUEL (8.0): moonlight, cold and clear, so that red and cyan are the only loud things. One falls through violet and salmon; two worlds have no sun, only the light of the border; the last word has the morning
const DUEL_DAY := {
	"moon": {"shade": "2C6CB0", "bounce": "2C8C94", "haze": "48C0B4", "low": "9CF0D8", "sunny": "F0FFF4", "night": "06203C", "tilt": Vector2(-34, -46), "power": 1.26, "air": Vector3(0, 0, 0), "high": "021C2C", "mid": "0A5C68", "sky": "5CDCB8", "disc": "F4FFF0", "far": "0C5864", "near": "073848", "lamp": "FFE08C", "line": "041C2C", "beam": 0.3},      # 9.0: jade under a black sun
	"fall": {"shade": "5A48C0", "bounce": "D05C8C", "haze": "A878DC", "low": "FF9CA4", "sunny": "FFE4DC", "night": "180E4C", "tilt": Vector2(-28, -40), "power": 1.22, "air": Vector3(0, 0, 0), "high": "1C1660", "mid": "7038B0", "sky": "FF8C98", "disc": "FFF0EC", "far": "5A34A8", "near": "34207C", "lamp": "FFD890", "line": "120A3C", "beam": 0.3},
	"two": {"shade": "3C48A8", "bounce": "5C3C98", "haze": "4860B0", "low": "9CB4F0", "sunny": "F4F0FF", "night": "0A0C38", "tilt": Vector2(-44, 20), "power": 1.26, "air": Vector3(0, 0, 0), "high": "06082C", "mid": "20307C", "sky": "5060A8", "disc": "FFFFFF", "far": "20287C", "near": "141850", "lamp": "FFD890", "line": "06082C", "beam": 0.3},
	"tube": {"shade": "4838C0", "bounce": "C04CB4", "haze": "F0A0E8", "low": "FFB4E4", "sunny": "FFF0FF", "night": "120A48", "tilt": Vector2(-24, 14), "power": 1.45, "air": Vector3(0, 0, 0), "high": "0C0840", "mid": "5028A8", "sky": "FF8CE0", "disc": "FFF6FF", "far": "4428A0", "near": "241470", "lamp": "FFD890", "line": "0A0638", "beam": 0.3},
	"white": {"shade": "6C74C8", "bounce": "B4A8D8", "haze": "F4F0FA", "low": "FFFFFF", "sunny": "FFFFFF", "night": "20204C", "tilt": Vector2(-46, 24), "power": 1.32, "air": Vector3(0, 0, 0), "high": "E8E4F0", "mid": "F4F0F4", "sky": "FFFFFF", "disc": "FFFFFF", "far": "C0C0D0", "near": "9090A8", "lamp": "FFF0D0", "line": "0A0818", "beam": 0.2},
	"free": {"shade": "6C78E0", "bounce": "E88CC4", "haze": "E8C8F4", "low": "FFC4D8", "sunny": "FFE8F0", "night": "2C2C74", "tilt": Vector2(-36, 40), "power": 1.3, "air": Vector3(0, 0, 0), "high": "3C5CE0", "mid": "E88CCC", "sky": "FFB8C0", "disc": "FFFBF4", "far": "7C8CF0", "near": "B08CE0", "lamp": "FFF0B8", "line": "1E1860", "beam": 0.4}}      # rose, not gold: gold on blue cloth is brown
const DUEL_WAY := [[110.0, "moon"], [190.0, "fall"], [290.0, "fall"], [390.0, "two"], [700.0, "two"], [900.0, "tube"], [1100.0, "tube"], [1300.0, "white"]]      # the third side at 1000, the paper at 1400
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
	if way_.is_empty(): way_ = (DUEL_WAY if w.sky.duel else WAR_WAY if w.sky.war else SKY_WAY) if w.sky else _way()
	var D: Dictionary = (DUEL_DAY if w.sky.duel else WAR_DAY if w.sky.war else SKY_DAY) if w.sky else DAY; var d: Dictionary = D[way_[0][1]]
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
