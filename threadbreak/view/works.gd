extends Node3D
# THE GREAT GEAR, from outside. What moves what can be followed with the eye: switch in the floor -> rod -> gear -> crank with the ring, belts to the winches, chains to the two lifts. Only reads sim/gear.gd.
#   the lamps on it say what it does: warm = ready      cyan = runs      dark = rests      red = choked
const Kit := preload("res://view/kit.gd")
var g; var big := Node3D.new(); var arm: MeshInstance3D; var pads := []; var drums := []; var lamps: StandardMaterial3D; var belts := []; var belt_m: StandardMaterial3D; var small := []; var was := 0.0
func build(w, place, kit) -> void:
	g = w.gear; if g == null: return
	var iron: Material = place.metal(Color("3A454D"), {"rusty": 0.30, "worn": 1.0, "panel": 0.0, "local": true}); var brass: Material = place.metal(Color("9A6A2E"), {"rusty": 0.20, "worn": 0.8, "panel": 0.0, "metal": 0.7, "local": true}); var dark: Material = place.metal(Color("151C22"), {"rusty": 0.3, "worn": 0.6, "panel": 0.0, "local": true})
	lamps = Kit.lamp(Kit.LIGHT, 1.2); belt_m = Kit.lamp(Color("6A5138"), 0.35); var up := Vector3(PI / 2, 0, 0); var r := 2.7
	# the gear itself, behind the ring it carries
	add_child(big); big.position = Vector3(g.c.x, g.c.y, -2.3); var k := Kit.new(); k.add(k.ring(r * 0.80, r * 0.97, 36, 5), Vector3.ZERO, iron, up); k.add(k.rod(r * 0.24, 0.7, 16), Vector3.ZERO, brass, up); k.add(k.ring(r * 0.52, r * 0.58, 28, 4), Vector3.ZERO, brass, up)
	for i in 6: var a := i * TAU / 6; k.beam(Vector3(cos(a), sin(a), 0) * r * 0.2, Vector3(cos(a), sin(a), 0) * r * 0.86, r * 0.10, iron)
	for i in 24: var a := i * TAU / 24; k.add(k.box(r * 0.15, r * 0.13, 0.44), Vector3(cos(a), sin(a), 0) * r * 1.02, iron, Vector3(0, 0, a))
	for i in 3: var a := i * TAU / 3 + 0.5; k.add(k.ball(0.11, 8), Vector3(cos(a) * r * 0.55, sin(a) * r * 0.55, 0.32), lamps)
	k.done(big, false)
	arm = MeshInstance3D.new(); arm.mesh = kit.box(1.0, 0.26, 0.20); arm.material_override = brass; add_child(arm)
	k = Kit.new(); k.add(k.box(0.7, 10.0, 0.5), Vector3(g.c.x, g.c.y + 4.6, -3.1), dark)      # it hangs from the roof
	# two pulleys on each side: the belt from the gear to the winch
	for q in g.winches:
		var s := signf(q.p.x - g.c.x); var p0 := Vector3(g.c.x, g.c.y, -2.9); var p1 := Vector3(q.p.x - s * 0.2, q.p.y + 2.6, -2.9); for o in [-0.42, 0.42]: belts.append(_belt(k, p0 + Vector3(0, o, 0), p1 + Vector3(0, o, 0), dark))
		var d := Node3D.new(); d.position = p1; add_child(d); var z := Kit.new(); z.add(z.rod(0.50, 0.3, 18), Vector3.ZERO, brass, up); z.add(z.box(0.9, 0.12, 0.34), Vector3.ZERO, dark); z.done(d, false); drums.append(d)
	for l in g.lifts:      # the lift: its chains run over a wheel under the roof
		var c: Vector2 = l.s.r.get_center(); var d := Node3D.new(); d.position = Vector3(c.x, l.y0 + 9.6, -1.8); add_child(d); var z := Kit.new(); z.add(z.ring(0.42, 0.60, 20, 5), Vector3.ZERO, iron, up); z.add(z.box(1.0, 0.10, 0.12), Vector3.ZERO, brass); z.done(d, false); drums.append(d)
	k.done(self, false)
	# the switches: a plate that goes down, a lamp at each end, an arrow pressed into it
	for p in g.pads:
		var n := Node3D.new(); add_child(n); n.position = Vector3((p.x0 + p.x1) / 2, p.y, 0); var z := Kit.new(); z.add(z.box(p.x1 - p.x0, 0.20, 2.2, 0.05), Vector3(0, 0.03, -0.1), brass); for sx in [-0.72, 0.72]: z.add(z.box(0.14, 0.10, 1.9), Vector3(sx, 0.13, -0.1), lamps)
		for i in 2: for sx in [-1.0, 1.0]: z.add(z.box(0.42, 0.05, 0.13), Vector3(sx * 0.15, 0.14, 0.35 - i * 0.7), dark, Vector3(0, sx * 0.7, 0))
		z.done(n, false); pads.append(n)
	tick(0, null)
func _belt(k, a: Vector3, b: Vector3, m: Material) -> Array: k.bar(a, b, 0.035, m, 4); return [a, b]
func tick(_dt: float, _pl) -> void:
	if g == null: return
	var c := Color("FFD29A"); var e := 1.1
	match g.st:
		"fast": c = Color("64F5FF"); e = 1.9
		"rest": c = Color("536875"); e = 0.35
		"stopped": c = Color("FF5049") if g.t > 0 else Color("536875"); e = 1.2 if g.t > 0 else 0.4
	lamps.emission = c; lamps.emission_energy_multiplier = e; big.rotation.z = g.a
	var turned := wrapf(g.a - was, -PI, PI); was = g.a; for d in drums: d.rotation.z += turned * 2.6
	var d: Vector2 = (g.ring.p - g.c) if g.ring else Vector2(1, 0); arm.position = Vector3(g.c.x + d.x * 0.5, g.c.y + d.y * 0.5, -1.2); arm.rotation.z = d.angle(); arm.scale.x = maxf(0.2, d.length() + 0.4)
	for i in pads.size(): pads[i].position.y = g.pads[i].y - 0.15 * g.pads[i].down
