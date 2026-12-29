extends "res://view/sever.gd"
# THE GIANT (9.0): behind every picture is only paper, so SEVER drew himself bigger. The same body, twenty-four times his size, all ink (shaders/ink.gdshader), one arm stretched out with the blade one runs on. Moved by view/deep_place.gd; only looks.
const INK := preload("res://shaders/ink.gdshader"); const BIG := 24.0; var inks := []; var act_ := "hold"; var act_t := 0.0; var gone := 0.0; var eye_glow: StandardMaterial3D
func ink(white: float, dense := 1.0) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = INK; m.set_shader_parameter("strokes", preload("res://models/strokes.webp")); m.set_shader_parameter("white", white); m.set_shader_parameter("dense", dense); inks.append(m); return m
func _skin() -> void:
	eye_glow = Kit.lamp(Color(1.0, 0.10, 0.16), 2.2); glow_m = eye_glow; var b := ink(0.0, 0.8); var p := ink(1.0, 1.4); var g := ink(0.0, 2.0)
	skin.merge({"cloth": b, "cloth2": g, "pale": p, "trim": g, "leather": b, "linen": b, "brass": p, "steel": p, "hair": b, "void": Kit.flat(Color(0.02, 0.0, 0.01), 1.0), "glow": eye_glow}, true); painted.clear()
func _ready() -> void:
	super(); made_["hold"] = M.pose({"r": [0, 0, 2], "s": [0, 0, 4], "c": [0, 0, 4], "h": [0, 0, 10], "A": [74, -4, 6], "B": [74, -4, 6], "L": [-10, 10, 8], "M": [14, 10, 14], "y": 0, "n": 0}); made_["struck"] = M.pose({"r": [0, 0, -10], "s": [0, 0, -14], "c": [0, 0, -12], "h": [0, 14, -34], "A": [96, 0, 26], "B": [70, 50, 40], "L": [-4, 14, 10], "M": [22, 12, 24], "y": 0, "n": 0}); made_["fall"] = M.pose({"r": [0, 0, -30], "s": [0, 0, -22], "c": [0, 0, -14], "h": [0, -20, -40], "A": [130, 40, 30], "B": [110, 60, 40], "L": [20, 16, 40], "M": [-10, 14, 60], "y": 0, "n": 0})
	two.visible = false; ghosts.visible = false; root.scale = Vector3(1.64, 1.80, 1.64); scale = Vector3.ONE * BIG; size_ = BIG; deep = 0.001; body.extra_cull_margin = 200.0; for n in [body, wheel, needle]: n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func _choose(_pl, _dt: float, time: float, _v: Vector2) -> Array:
	var o: PackedFloat32Array = made_[{"hold": "hold", "struck": "struck", "fall": "fall"}[act_]].duplicate(); o[M.AT.c + 2] += 1.6 * sin(time * 0.9); o[M.AT.h] += 3.0 * sin(time * 0.6); return [act_, o, 0.5 if act_ == "hold" else 0.10]
func _weapon(pl, time: float, v: Vector2) -> void: super(pl, time, v); needle.visible = false; two.visible = false
## where he stands, how he does, cracks 0..1, how far he is torn
func show_big(dt: float, time: float, at: Vector3, how: String, crack: float, torn: float, hot_: float, on: bool) -> void:
	visible = on; if not on: wheel.visible = false; return
	if how != act_: act_ = how; act_t = 0.0
	act_t += dt; var q := pl_; q.v = Vector2.ZERO; q.face = 1.0; q.ground = false; near = 0.0; front = 0.0; base_z = at.z; snap = 0.6 + 0.4 * sin(time * 0.4); st_ = "tell" if how == "hold" else "open"; rotation = Vector3(0, -PI / 2 + 0.24, 0); tick(dt * 0.6, time * 0.5, q, Vector2(at.x, at.y)); visible = on; wheel.visible = on and torn < 0.5
	for m in inks: m.set_shader_parameter("clock", fmod(time, 100.0)); m.set_shader_parameter("gone", torn); m.set_shader_parameter("hot", hot_)
	skin.pale.set_shader_parameter("crack", crack); eye_glow.emission_energy_multiplier = 2.2 + 3.0 * hot_ + 1.2 * sin(time * 5.0) * crack
