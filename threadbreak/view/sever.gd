extends "res://view/hero.gd"
# SEVER, seen: the hero's bones and poses (view/hero.gd), another body (tools/blender/sever.py), the rings of a pair of shears behind his head, one half of it in each hand. Moved by sim/duel.gd `him`; only reads.
const Plus := preload("res://view/plus.gd"); const RED := Color("FF2F4C"); const Ghosts := preload("res://view/ghosts.gd")
## what hero.gd asks of somebody who is played: he has none of the buttons
class Him:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var face := -1.0; var ground := false; var hit_t := -1.0; var id := ""; var serial := 0; var hit_dir := Vector2.LEFT; var lift_t := 0.0; var stun := 0.0; var wv := {"q": null, "reeling": false}; var wind := -1.0; var parry_t := 0.0; var a = null; var zip_t := 0.0; var zip_d := Vector2.ZERO; var dash_t := 0.0; var dash_v := Vector2.ZERO; var line = null; var dead := false; var safe := 0.0; var hearts := 1; var most := 1
	func _up() -> float: return 1.0
const POSES := {
	"float": {"r": [0, 6, 4], "s": [0, 0, 2], "c": [0, 10, 0], "h": [0, -10, -8], "A": [-34, 34, 14], "B": [-26, 40, 18], "L": [16, 7, 30, -34], "M": [-12, 5, 52, -44], "y": 30, "n": -24},
	"point": {"r": [0, 26, -6], "s": [0, 6, -4], "c": [0, 30, -4], "h": [0, -34, 0], "A": [152, 26, 24], "B": [-40, 46, 20], "L": [24, 8, 40, -30], "M": [-16, 5, 60, -44], "y": 26, "n": 4},
	"cut": {"r": [0, -26, 26], "s": [0, -8, 12], "c": [0, -36, 12], "h": [0, 30, -24], "A": [20, -8, 4], "B": [-70, 50, 10], "L": [-20, 8, 30, -40], "M": [44, 6, 80, -20], "y": 24, "n": -30},
	"rush": {"r": [0, 10, 66], "s": [0, 0, 6], "c": [0, 14, 0], "h": [0, -8, -58], "A": [-120, 30, 8], "B": [-130, 34, 10], "L": [-18, 5, 12, -50], "M": [30, 5, 86, -40], "y": 20, "n": -160},
	"open": {"r": [0, 14, 26], "s": [0, 0, 16], "c": [6, 0, 16], "h": [10, 0, 14], "A": [24, 20, 30], "B": [34, 18, 26], "L": [30, 14, 70], "M": [2, 10, 86, -30], "y": 34, "n": -70},
	"hit": {"r": [0, 10, -34], "s": [0, 0, -18], "c": [0, 0, -12], "h": [0, 0, -26], "A": [70, 50, 26], "B": [96, 46, 26], "L": [50, 12, 40, -20], "M": [16, 8, 70, -20], "y": 30, "n": 20},
	"stand": {"r": [0, 4, 0], "s": [0, 0, -2], "c": [0, 8, -4], "h": [0, -8, -4], "A": [-10, 26, 8], "B": [-6, 28, 8], "L": [-8, 8, 8], "M": [12, 8, 12], "y": 38, "n": -50}}
var made_ := {}; var pl_ := Him.new(); var two: MeshInstance3D; var ghosts: Node3D; var snap := 9.0; var grain_: Texture2D; var slash := 9.0; var glow_m: StandardMaterial3D; var hot := 0.0; var painted := []; var halo := 0.0; var stand := false
func _model() -> PackedScene: return preload("res://models/sever.glb")
func _wheel() -> String: return "rings"
func _p(c: Color) -> ShaderMaterial: var m := Plus.paint(grain_); m.set_shader_parameter("role", 9.0); m.set_shader_parameter("tinted", 1.0); m.set_shader_parameter("base", c); m.set_shader_parameter("actor", 1.0); painted.append(m); return m
func _skin() -> void:
	glow_m = Kit.lamp(Color(1.0, 0.18, 0.28), 1.7); var white := _p(Color("F6F4FF")); var steel := _p(Color("B8C6E8"))
	skin.merge({"cloth": white, "cloth2": _p(Color("DCDCF6")), "pale": _p(Color("FFFFFF")), "trim": _p(Color("D81840")), "leather": _p(Color("1A1638")), "linen": _p(Color("241F4C")), "brass": _p(Color("C8D2F0")), "steel": steel, "hair": _p(Color("15112E")), "void": Kit.flat(Color(0.012, 0.008, 0.03), 1.0), "glow": glow_m}, true)
func _ready() -> void:
	super(); for e in eyes: e.visible = false
	cloth.visible = false; for n in skel.find_children("*", "MeshInstance3D", true, false): if n != body and n.get_parent() is BoneAttachment3D: n.visible = false
	wheel.visible = true; two = MeshInstance3D.new(); two.mesh = needle.mesh; two.top_level = true; add_child(two); _dress(two); root.scale = Vector3(1.64, 1.80, 1.64); tone = RED; ghosts = Ghosts.new(); add_child(ghosts); ghosts.top_level = true; ghosts.setup(self); for k in POSES: made_[k] = M.pose(POSES[k])
## h = sim/duel.gd Sever, u = where a clash stands between two beats
func show_(dt: float, time: float, h, u: float, whole_: bool) -> void:
	var q := pl_; q.v = h.v if h.st not in ["away", "rush"] else (h.p - q.p) / maxf(dt, 0.001) if dt > 0.0 else q.v; q.v = q.v.limit_length(30.0); q.p = h.p; q.face = h.face; q.hit_dir = Vector2(h.face, 0); q.ground = false; q.hit_t = -1.0; st_ = h.st; t_ = h.t; hit_ = h.hit_t; until_ = h.until; k_ = h.k; u_ = u; snap += dt; slash += dt
	hot = maxf(0.0, 1.0 - h.hit_t * 9.0); for m in painted: m.set_shader_parameter("hot", Color(1, 0.55, 0.5) * hot * 0.8)
	near = 0.0; front = -0.15; tick(dt, time, q, h.p); if h.st in ["away", "rush", "thrown"] and dt > 0.0: ghosts.leave(Color(1.0, 0.25, 0.36), 0.42, 0.035)
	ghosts.tick(dt); glow_m.emission_energy_multiplier = 1.5 + 1.2 * float(h.st == "tell") + 2.0 * hot if not whole_ else 0.6
var st_ := "drift"; var t_ := 0.0; var hit_ := 9.0; var until_ := 0.0; var k_ := ""; var u_ := 0.0
func _choose(_pl, _dt: float, time: float, _v: Vector2) -> Array:
	if stand: return ["stand", made_.stand, 0.2]
	if st_ == "beaten": return ["beaten", M.mix(made_.hit, M.state("fall"), clampf(t_ * 0.6, 0, 1)), 0.1]
	if st_ == "thrown": var o := M.state("stun").duplicate(); o[M.AT.r + 2] -= t_ * 1500.0; return ["thrown", o, 0.04]
	if st_ == "clash": var a := M.at("cross", lerpf(0.35, 1.25, u_), M.state("idle")); return ["clash", a, 0.05]
	if hit_ < 0.20: return ["hit", M.mix(made_.hit, made_.open, clampf((hit_ - 0.06) / 0.14, 0, 1)), 0.03]
	if slash < 0.34: return ["cut", M.mix(made_.cut, made_.float, clampf((slash - 0.16) / 0.18, 0, 1)), 0.035]
	match st_:
		"tell": var o: PackedFloat32Array = made_.point.duplicate(); o[M.AT.A] += 8.0 * sin(time * 30.0) * clampf(t_, 0, 1); return ["point", o, 0.12]
		"rush": return ["rush", M.mix(made_.point, made_.rush, clampf(t_ * 5.0, 0, 1)), 0.08]
		"away": return ["rush", made_.rush, 0.03]
		"open": var o: PackedFloat32Array = made_.open.duplicate(); o[M.AT.c + 2] += 5.0 * sin(time * 7.0); return ["open", o, 0.14]
	var f: PackedFloat32Array = made_.float.duplicate(); f[M.AT.A + 1] += 5.0 * sin(time * 1.9); f[M.AT.B + 1] += 5.0 * sin(time * 1.6 + 1.0); f[M.AT.L] += 6.0 * sin(time * 1.4); f[M.AT.M + 2] += 8.0 * sin(time * 1.7); return ["float", f, 0.22]
## he has let the blade go through: the shears behind him snap shut
func cut() -> void: slash = 0.0; snap = 0.0
func _weapon(pl, time: float, _v: Vector2) -> void:
	blade_im.clear_surfaces(); blade.visible = false; var n := 1 if side > 0 else 0; var gt := skel.global_transform; var k := 0
	for q in [[needle, n, hand_n], [two, 1 - n, hand]]:
		var hq := (gt * skel.get_bone_global_pose(b["hand%d" % q[1]])).basis.orthonormalized(); var na := deg_to_rad(cur[M.AT.n]); var dir := (hq * Vector3(cos(na), sin(na), 0)).normalized(); if deep == 0.0: dir.z *= 0.45
		q[0].global_transform = Transform3D(_point(dir.normalized()) * Basis.from_scale(Vector3.ONE * 1.42 * size_), q[2]); q[0].visible = visible; k += 1
	halo = lerpf(halo, 1.0 if st_ in ["tell", "rush", "clash"] else 0.0, 0.12); var c := gt * (skel.get_bone_global_pose(b.chest).origin + Vector3(-0.05, 0.14, 0)); var shut := exp(-snap * 9.0); var tilt := 0.10 * sin(time * 0.9) + 0.35 * shut
	var tw := Basis(Vector3.UP, rotation.y); wheel.global_transform = Transform3D(tw * Basis(Vector3.BACK, tilt * pl.face) * Basis(Vector3.UP, PI / 2 + 0.25 * pl.face) * Basis.from_scale(Vector3(1.0, 1.0 + 0.10 * halo, (1.0 + 0.16 * halo) * (1.0 - 0.45 * shut)) * 1.62 * size_), c + tw * Vector3(-0.10 * pl.face, 0.12, -0.55) * size_); wheel.visible = visible and st_ != "beaten"
func _scarf(_dt: float, _time: float, _at: Vector3, _vv: Vector2) -> void: pass
