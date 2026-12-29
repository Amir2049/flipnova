extends Node3D
# THE WAY TO HIM, seen (12.0, rules: sim/way.gd, sim/jaws.gd): roofs in the sun, SEVER's giant shears on their cranes, the red ropes they cut and what hangs on them, one tower up to the sky, storey by storey, and its top that comes down. SEVER himself stands far off, again and again. Child of view/rift_place.gd (P). Only reads.
const Real := preload("res://view/real.gd"); const Kit := preload("res://view/kit.gd"); const W := preload("res://sim/way.gd"); const SEE := 66.0; const CYAN := Color(0.30, 0.85, 1.0, 0.5); const STEEL := Color(0.80, 0.85, 0.95); const PALE := Color(1.0, 1.0, 1.0); const BASE := 23.0
var P; var way; var clock := 0.0; var roof_ := []; var block_ := []; var crane_ := []; var bit := {}; var frame := []; var shear := {}; var bridge_: Node3D; var load_: Node3D; var lift_: Node3D; var weight_: Node3D; var top_: Node3D; var fell := {}; var spot := -1; var edge_ := []; var m_: ShaderMaterial; var stub: Node3D; var hook: Node3D; var gone_t := -1.0; var hooks := []; var blade_a: ArrayMesh; var blade_b: ArrayMesh; var grip_: ArrayMesh; var edge_m: ArrayMesh; var hum := 0.0; var im := ImmediateMesh.new()
## what sim/duel.gd Sever is for view/sever.gd, when he only stands and looks
class Far:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var face := -1.0; var st := "drift"; var t := 1.0; var hit_t := 9.0; var until := 9.0; var k := ""; var hp := 1.0; var HP := 1.0; var n := 0
var far := Far.new()
## where he is seen: [from x, to x, from y, to y, where he stands: x, y, depth]
const SPOTS := [[-356.0, -296.0, -20.0, 30.0, Vector3(-300.0, 14.0, -30.0)], [-262.0, -206.0, -20.0, 30.0, Vector3(-204.0, 18.0, -32.0)], [-170.0, -142.0, -20.0, 30.0, Vector3(-138.0, 13.0, -26.0)], [-130.0, -80.0, 29.0, 60.0, Vector3(-74.0, 42.0, -26.0)]]
func build(place) -> void:
	P = place; way = P.s.way; m_ = P.cloth_m.roof; var i := 0
	for q in W.ROAD:
		i += 1; var w: float = q[2] - q[1]; var at := Vector3((q[1] + q[2]) / 2, q[3], 0); match q[4]:
			"roof": roof_.append(_n(Real.roof(w, i + 20, 44.0, q[0] != "hall"), m_, at))
			"floor": bit[q[0]] = _n(slab(w, i, 0.8), m_, at)
			"slab": bit[q[0]] = _n(slab(w, i, 0.4), m_, at)
	for q in W.BLOCKS: block_.append(_n(Real.crate(Vector2(q[1] - q[0], q[3] - q[2]), i), m_, Vector3((q[0] + q[1]) / 2, q[3], 0))); i += 1
	load_ = _n(Real.crate(Vector2(3.6, 2.2), 1), m_, Vector3.ZERO); lift_ = _n(cage(7.0), m_, Vector3.ZERO); weight_ = _n(Real.crate(Vector2(W.WEIGHT.x1 - W.WEIGHT.x0, W.WEIGHT.h), 0), m_, Vector3.ZERO); top_ = _n(top(), m_, Vector3.ZERO); bridge_ = Node3D.new(); add_child(bridge_); bridge_.position = Vector3(-128.0, 2.0, 0); var b := _n(Real.bridge(14.0), m_, Vector3(-7.0, 0, 0)); b.reparent(bridge_, false)
	for k in 7: frame.append(_n(storey(k), m_, Vector3(-108.0, 2.0 + 7.4 * k, 0)))
	crane_ = [_n(crane([Vector2(-298.0, 10.8), Vector2(-269.0, 13.0)], 23.0, [0]), m_, Vector3(-298.0, 23.0, 0)), _n(crane([Vector2(-233.0, 14.5), Vector2(-221.5, 15.0), Vector2(-210.0, 14.0)], 25.0, [0, 1, 2]), m_, Vector3(-233.0, 25.0, 0))]
	for k in [4, 5, 7]: hooks.append([_n(chain(), m_, Vector3(W.RINGS[k][0], W.RINGS[k][1], 0)), k])
	hook = _n(chain(), m_, Vector3.ZERO); blade_a = blade(1.0); blade_b = blade(-1.0); edge_m = edge(); grip_ = grips()
	var o := MeshInstance3D.new(); o.mesh = im; o.custom_aabb = Kit.EVERYWHERE; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)
	for q in SPOTS: P.tall.append({"k": 2, "p": Vector3(q[4].x, q[4].y - 0.75 - 62.7, q[4].z - 5.2), "s": 1.0, "h": 62.0, "cut": false, "keep": true, "c": Color(0.45, 0.4, 0.2, 0.4), "n": Vector2.UP, "off": 0.0, "t": -1.0, "w": 0.0})
	for q in P.tall: if q.p.x > -190.0 and q.p.x < -20.0 and q.p.z > -34.0 and not q.has("keep") and not q.has("fall"): q.p.y -= 22.0      # round the tower the houses are lower: one looks out over them
func _n(mesh: Mesh, m: Material, at: Vector3) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = m; n.position = at; n.custom_aabb = mesh.get_aabb().grow(4.0); add_child(n); return n
# ------------------------------------------------------------------ what it is built of
## a floor of the tower: concrete, its edge bright so that one sees where it ends, steel under it
static func slab(w: float, i: int, h: float) -> ArrayMesh:
	var m := Real.Made.new(); m.box(Vector3(0, -h / 2, -2.8), Vector3(w, h, 9.6), 21, 20, Color(0.95, 0.97, 1.0), 0.0); m.box(Vector3(0, -0.09, 2.02), Vector3(w + 0.06, 0.18, 0.10), 22, 22, Color(1.15, 1.18, 1.22), 0.0); m.box(Vector3(0, -h - 0.16, -7.0), Vector3(w, 0.32, 0.30), 23, 23, STEEL)
	for k in 3: if w > 6.0: m.rod(Vector3(-w / 2 + 0.6 + k * 0.5 + (i % 3), 0.0, -6.4 - 0.4 * k), Vector3(-w / 2 + 0.6 + k * 0.5 + (i % 3), 1.0 + 0.5 * ((i + k) % 3), -6.4 - 0.4 * k), 0.05, 23, STEEL, 5)
	return m.done()
## the bones of one storey: columns at both ends and behind, a cross of steel, glass in some places. Open to the eye and to the sky
static func storey(k: int) -> ArrayMesh:
	var m := Real.Made.new(); var h := 7.4; for x in [-20.6, 20.6]: for z in [-7.4, -1.6]: m.box(Vector3(x, h / 2, z), Vector3(0.9, h, 0.9), 21, 21, PALE)
	for x in [-7.0, 7.0]: m.box(Vector3(x, h / 2, -7.6), Vector3(0.7, h, 0.7), 21, 21, PALE)
	m.box(Vector3(0, h - 0.2, -7.6), Vector3(42.0, 0.4, 0.5), 23, 23, STEEL); var s := 1.0 if k % 2 else -1.0; m.rod(Vector3(-13.8 * s - 6.6, 0, -7.8), Vector3(-13.8 * s + 6.6, h, -7.8), 0.09, 23, STEEL, 5); m.rod(Vector3(-13.8 * s + 6.6, 0, -7.8), Vector3(-13.8 * s - 6.6, h, -7.8), 0.09, 23, STEEL, 5)
	if k in [0, 2, 4, 5]: m.box(Vector3(13.8 * s, h / 2, -8.6), Vector3(13.0, h - 0.5, 0.3), 10 + [0, 0, 3, 0, 1, 5, 0][k], 21, Color(0.75, 0.05, 0.2 * k, 0.0), 0.0)
	return m.done()
static func cage(w: float) -> ArrayMesh:
	var m := Real.Made.new(); m.box(Vector3(0, -0.17, -1.4), Vector3(w, 0.34, 5.6), 23, 22, Color(0.95, 1.0, 1.1), 0.2); for x in [-w / 2 + 0.1, w / 2 - 0.1]: m.rod(Vector3(x, 0, -4.0), Vector3(x, 4.2, -4.0), 0.10, 23, STEEL, 6); m.rod(Vector3(x, 4.2, -4.0), Vector3(0, 6.0, -4.0), 0.07, 23, STEEL, 5)
	m.box(Vector3(0, 1.0, -4.0), Vector3(w, 0.10, 0.10), 23, 23, STEEL); m.rod(Vector3(0, 6.0, -4.0), Vector3(0, 60.0, -4.0), 0.06, 23, STEEL, 5); return m.done()
## the top of the tower: its last floor, a torn storey under it, a mast
static func top() -> ArrayMesh:
	var w := 21.5; var m := Real.Made.new(); m.box(Vector3(0, -0.45, -2.8), Vector3(w, 0.9, 9.6), 21, 20, Color(0.95, 0.97, 1.0)); m.box(Vector3(0, -0.09, 2.02), Vector3(w + 0.06, 0.18, 0.10), 22, 22, Color(1.15, 1.18, 1.22)); for k in 9: var x := -w / 2 + w * (k + 0.5) / 9; var d := 3.0 + 2.6 * fposmod(sin(k * 7.7) * 43.0, 1.0); m.box(Vector3(x, -0.9 - d / 2, -5.0), Vector3(w / 9 - (0.0 if k % 3 else 0.9), d, 5.6), 10 + k % 5, 21, Color(0.7, 0.2, 0.1 * k, 0.0)); m.rod(Vector3(x, -0.9 - d, -3.0), Vector3(x + 0.4, -2.0 - d, -2.8), 0.05, 23, STEEL, 4)
	for x in [-w / 2 + 0.4, w / 2 - 0.4]: m.box(Vector3(x, 0.55, -7.2), Vector3(0.5, 1.1, 0.5), 21, 21, PALE)
	m.box(Vector3(0, 0.9, -7.2), Vector3(w, 0.12, 0.12), 23, 23, STEEL); for x in [-3.4, -1.8]: m.rod(Vector3(x, 0, -6.4), Vector3(-2.6, 15.0, -6.4), 0.11, 23, STEEL, 6)
	for k in 6: m.rod(Vector3(-3.3 + k * 0.12, 2.2 * k + 0.4, -6.4), Vector3(-1.9 - k * 0.12, 2.2 * k + 1.8, -6.4), 0.05, 23, STEEL, 4)
	m.box(Vector3(-2.6, 15.2, -6.4), Vector3(0.4, 0.4, 0.4), 30, 30, Color(1.0, 0.12, 0.10, 1.0)); m.box(Vector3(6.0, 1.2, -6.2), Vector3(4.0, 2.4, 2.6), 22, 23, Color(0.9, 0.95, 1.05)); return m.done()
static func hoop(m, at: Vector3, r := 0.55) -> void: for i in 14: var u := TAU * i / 14.0; var v := TAU * (i + 1) / 14.0; m.rod(at + Vector3(sin(u) * r, cos(u) * r, 0), at + Vector3(sin(v) * r, cos(v) * r, 0), 0.075, 30, CYAN, 5)
static func chain() -> ArrayMesh: var m := Real.Made.new(); hoop(m, Vector3.ZERO); m.rod(Vector3(0, 0.55, 0), Vector3(0, 40.0, -0.6), 0.03, 23, STEEL, 4); m.box(Vector3(0, 0.95, 0), Vector3(0.42, 0.5, 0.3), 24, 24, Color(0.8, 0.85, 0.95)); return m.done()
## a tower crane: its arm lies behind the road, from it hang the hooks of `on`. The foot is somewhere below in the street
static func crane(R: Array, y: float, on: Array) -> ArrayMesh:
	var m := Real.Made.new(); var x0: float = R[0].x; var a := -7.0; var b: float = R[-1].x - x0 + 9.0; var g := Color(1.05, 1.08, 1.15); var mast := a + 3.0; var z := -1.4; var n := int((b - a) / 2.4)
	for s in [-0.6, 0.6]: m.rod(Vector3(a, 0, z + s), Vector3(b, 0, z + s), 0.08, 23, g, 5)
	m.rod(Vector3(a, 1.3, z), Vector3(b, 1.0, z), 0.09, 23, g, 5); for i in n: var p := a + (b - a) * i / n; var q := a + (b - a) * (i + 0.5) / n; var r := a + (b - a) * (i + 1.0) / n; for s in [-0.6, 0.6]: m.rod(Vector3(p, 0, z + s), Vector3(q, 1.2, z), 0.04, 23, g, 4); m.rod(Vector3(q, 1.2, z), Vector3(r, 0, z + s), 0.04, 23, g, 4)
	m.box(Vector3(mast, 1.2, z - 0.2), Vector3(1.9, 2.3, 1.8), 24, 23, Color(0.75, 0.85, 1.0), 0.3); m.box(Vector3(a - 1.6, 0.2, z), Vector3(2.4, 1.9, 1.6), 21, 21, g); m.rod(Vector3(mast, 2.3, z), Vector3(mast, 6.0, z), 0.12, 23, g, 5); m.rod(Vector3(mast, 6.0, z), Vector3(b - 3.0, 1.1, z), 0.035, 23, g, 4); m.rod(Vector3(mast, 6.0, z), Vector3(a - 1.0, 1.0, z), 0.035, 23, g, 4)
	for s in [Vector2(-0.8, -0.8), Vector2(0.8, -0.8), Vector2(-0.8, 0.8), Vector2(0.8, 0.8)]: m.rod(Vector3(mast + s.x, -60.0, z - 5.2 + s.y), Vector3(mast + s.x, 0.0, z - 5.2 + s.y), 0.10, 23, g, 5)
	for i in 24: var h := -2.4 * i; var s := 1.0 if i % 2 else -1.0; m.rod(Vector3(mast - 0.8 * s, h, z - 4.4), Vector3(mast + 0.8 * s, h - 2.4, z - 4.4), 0.045, 23, g, 4)
	m.box(Vector3(mast, -0.3, z - 2.6), Vector3(1.4, 0.5, 6.6), 23, 23, g)
	for i in on: var x: float = R[i].x - x0; var ry: float = R[i].y - y; m.rod(Vector3(x, 0, z * 0.4 - 0.5), Vector3(x, ry + 1.15, 0), 0.03, 23, g, 4); m.box(Vector3(x, ry + 0.95, 0), Vector3(0.42, 0.55, 0.30), 24, 24, Color(0.8, 0.85, 0.95)); hoop(m, Vector3(x, ry, 0))
	return m.done()
# ------------------------------------------------------------------ his shears. Made 11 m long with the pin at 0, tips down; a blade is a long triangle that is thin at its edge
static func wide_(u: float) -> float: return (1.25 * pow(1.0 - u, 0.75) + 0.10 * (1.0 - u)) * smoothstep(-0.12, 0.10, u) + 0.02
static func blade(s: float) -> ArrayMesh:
	var m := Real.Made.new(); var L := 11.0; var N := 14; var z := 0.16 * s
	for i in N:
		var a := float(i) / N; var b := float(i + 1) / N; var ya := -L * a + 0.6; var yb := -L * b + 0.6; var wa := wide_(a); var wb := wide_(b); var e := 0.10; var t := 0.15; var f := 0.42      # edge, bevel, back
		for q in [1.0, -1.0]:
			var o: float = z + t * q; var A := Vector3(s * -e, ya, z); var B := Vector3(s * -e, yb, z); var C := Vector3(s * wb * f, yb, o); var D := Vector3(s * wa * f, ya, o); var E := Vector3(s * wb, yb, o * 1.0); var F := Vector3(s * wa, ya, o * 1.0); var n1 := Vector3(-s * 0.35, 0, q).normalized()
			m.quad(A, B, C, D, n1, 22, Color(0.95, 1.0, 1.1), 0.0); m.quad(D, C, E, F, Vector3(s * 0.25, 0, q).normalized(), 23, Color(0.10, 0.11, 0.14), 0.0)
		m.quad(Vector3(s * wa, ya, z - t), Vector3(s * wb, yb, z - t), Vector3(s * wb, yb, z + t), Vector3(s * wa, ya, z + t), Vector3(s, 0, 0), 23, Color(0.10, 0.11, 0.14))
	return m.done()
static func edge() -> ArrayMesh:
	var m := Real.Made.new(); for i in 10: m.box(Vector3(0, 0.1 - 10.2 * (i + 0.5) / 10, 0), Vector3(0.10, 1.03, 0.10), 30, 30, Color.WHITE)
	return m.done()
static func grips() -> ArrayMesh:      # one handle: from the pin up and out to a ring
	var m := Real.Made.new(); m.rod(Vector3(0, 0, 0), Vector3(0.5, 2.0, 0), 0.24, 23, Color(0.10, 0.11, 0.14), 8); for i in 16: var u := TAU * i / 16.0; var v := TAU * (i + 1) / 16.0; m.rod(Vector3(1.0 + sin(u) * 0.85, 3.0 + cos(u) * 1.15, 0), Vector3(1.0 + sin(v) * 0.85, 3.0 + cos(v) * 1.15, 0), 0.17, 24, Color(0.75, 0.02, 0.05), 7)
	return m.done()
class Pair:
	var n: Node3D; var b := []; var e := []; var g := []; var em: StandardMaterial3D
func _pair() -> Pair:
	var q := Pair.new(); q.n = Node3D.new(); add_child(q.n); q.em = Kit.lamp(Color(1.0, 0.10, 0.12), 1.0)
	for s in 2: var a := Node3D.new(); q.n.add_child(a); var m := _n([blade_a, blade_b][s], m_, Vector3.ZERO); m.reparent(a, false); q.b.append(a); var e := _n(edge_m, q.em, Vector3(-0.12 if s == 0 else 0.12, 0, 0.16 if s == 0 else -0.16)); e.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; e.reparent(a, false); q.e.append(e); var g := _n(grip_, m_, Vector3.ZERO); g.scale.x = -1.0 if s == 0 else 1.0; g.reparent(a, false)
	var pin := Real.Made.new(); pin.rod(Vector3(0, 0, -0.5), Vector3(0, 0, 0.5), 0.42, 22, Color(1.1, 1.15, 1.2), 16); pin.box(Vector3(0, 2.1, -0.5), Vector3(0.5, 4.6, 0.3), 23, 23, STEEL); pin.rod(Vector3(0, 4.2, -0.5), Vector3(0, 40.0, -0.5), 0.07, 23, STEEL, 5); var p_ := _n(pin.done(), m_, Vector3.ZERO); p_.reparent(q.n, false); return q
func _shears() -> void:
	var there := {}; for j in way.jaws.list:
		if not j.on or absf(j.p.x - P.eye.x) > 44.0 or absf(j.p.y - P.eye.y) > 40.0: continue
		if not shear.has(j.tag): shear[j.tag] = _pair()
		var q: Pair = shear[j.tag]; there[j.tag] = true; q.n.visible = true; var k: float = j.len / 10.4; var tr := 0.0; var glow := 0.5; var u := 0.0
		if j.st == "tell": u = j.t / way.jaws.tell(j); tr = 0.035 * sin(clock * 70.0) * (0.4 + u); glow = 2.0 + 5.0 * u + 2.0 * sin(clock * 40.0)
		elif j.st == "shut": glow = 9.0
		q.n.position = Vector3(j.p.x, j.p.y, -0.95); q.n.rotation.z = atan2(j.d.x, -j.d.y); q.n.scale = Vector3(k, k, 1.0); var g: float = j.gape(); g = 1.0 - pow(1.0 - g, 2.0) if j.st == "back" else g; var a: float = j.a * (g * (1.0 + 0.06 * sin(clock * 1.3 + j.id)) + 0.05 * u) + tr
		q.b[0].rotation.z = a; q.b[1].rotation.z = -a; q.em.emission_energy_multiplier = glow
		if j.st == "tell": P.ribbon(im, [j.p + j.d * 1.0, j.p + j.d * (j.len + 0.6)], func(_k): return 0.03 + 0.05 * u, Color(1.0, 0.16, 0.22, 0.35 + 0.6 * u), P.line_m[0], 0.2)
		if j.st == "shut" or j.st == "hold" and j.t < 0.12: P.ribbon(im, [j.p + j.d * 0.6, j.p + j.d * (j.len + 2.5)], func(v): return 0.45 * (1.0 - absf(v - 0.5) * 1.8), Color(1.0, 0.92, 0.90, 1.0), P.line_m[0], 0.35)
	for k in shear: if not there.has(k): shear[k].n.visible = false
## the red ropes: tight and trembling while they hold, two loose ends once they are cut
func _ropes() -> void:
	for c in way.jaws.cords:
		if absf(c.a.x - P.eye.x) > 46.0 or absf(c.a.y - P.eye.y) > 40.0: continue
		var off := Vector2.ZERO; if c.what == "mast" and way.ride >= 0.0: off = way.road.top.r.position + Vector2(0, way.road.top.r.size.y) - Vector2(-113.5, 53.5)
		if c.on:
			var L := []; for i in 13: L.append(c.a.lerp(c.b, i / 12.0) + off + Vector2(0.035 * sin(clock * 26.0 + i * 1.7) * sin(PI * i / 12.0), 0))
			P.ribbon(im, L, func(_k): return 0.17, Color(0.85, 0.02, 0.08, 1.0), P.line_m[1], -0.05); P.ribbon(im, L, func(_k): return 0.055, Color(1.0, 0.45, 0.42, 1.0), P.line_m[0], 0.0); continue
		if c.t > 2.4: continue
		for s in 2:
			var from: Vector2 = [c.a, c.b][s] + off; var l: float = from.distance_to(c.at + off); var d: Vector2 = (c.at + off - from).normalized(); var L := []; for i in 13: var v := i / 12.0; var w := v * v * minf(1.0, c.t * 3.0); L.append(from + d * l * v * (1.0 - 0.3 * minf(1.0, c.t)) + Vector2(sin(c.t * 11.0 - v * 5.0) * 1.5 * w, (-3.0 if s == 0 else 1.6) * w * (1.0 - 0.25 * c.t)))
			P.ribbon(im, L, func(v): return 0.15 * (1.0 - 0.5 * v), Color(0.9, 0.05, 0.10, clampf(2.4 - c.t, 0.0, 1.0)), P.line_m[1], 0.0)
func fresh() -> void: fell.clear(); gone_t = -1.0; spot = -1; for q in P.tall: if q.has("keep"): q.cut = false
## he on the way: who stands there instead of the one of the rules
func him(real_):
	if not way.on or way.shade: P.him.base_z = 0.0; return real_
	var p: Vector2 = P.s.pl_.p if P.s.pl_ else Vector2(-354, 0); spot = -1; for i in SPOTS.size(): if p.x > SPOTS[i][0] and p.x < SPOTS[i][1] and p.y > SPOTS[i][2] and p.y < SPOTS[i][3]: spot = i
	if way.ride >= 0.0: spot = -1
	if spot >= 0: var q: Vector3 = SPOTS[spot][4]; far.p = Vector2(q.x, q.y); far.face = signf(p.x - q.x) if absf(p.x - q.x) > 2.0 else far.face; P.him.base_z = q.z
	else: var o: Dictionary = P.s.PLACES[0]; far.p = Vector2(o.him[0], o.him[1]); far.face = -1.0; P.him.base_z = 0.0      # at the end he waits on his own roof
	far.t += 0.016; return far
func _near(x: float, half := 0.0) -> bool: return absf(x - P.eye.x) < SEE + half
func tick(dt: float) -> void:
	im.clear_surfaces(); var on: bool = P.s.at == 0 and not P.home() and P.eye.x < 40.0; visible = on; if not on: return
	clock += dt; for n in roof_: n.visible = _near(n.position.x, 22.0) and P.eye.y < 46.0
	for n in block_ + crane_: n.visible = _near(n.position.x, 20.0)
	var R: Dictionary = way.road; var near: bool = _near(-108.0, 24.0); hook.visible = near and way.rings[6].on; for q in hooks: q[0].visible = near and way.rings[q[1]].on
	if way.on: hook.position = Vector3(way.rings[6].p.x, way.rings[6].p.y, 0)
	load_.visible = _near(-269.0); load_.position = Vector3(-269.0, 2.7 + (0.0 if R.load.on else 10.3 - W.fallen_(maxf(0.0, way.load_t), 10.3)), 0); load_.rotation.z = 0.0 if R.load.on else 0.03 * sin(clock * 1.7)
	# the bridge: drawn up, then it comes down and jumps once
	bridge_.visible = _near(-135.0, 12.0) and not (gone_t > 3.0); var u: float = clampf(way.bridge_t / 0.75, 0.0, 1.0) if way.bridge_t >= 0.0 else 0.0; var a := lerpf(-PI / 2 + 0.05, 0.0, u * u); if way.bridge_t > 0.75: var v: float = way.bridge_t - 0.75; a = -0.10 * absf(sin(v * 9.0)) * exp(-v * 4.0)
	if way.shade or way.beaten: gone_t = maxf(0.0, gone_t) + dt if way.shade or gone_t >= 0.0 else 9.0
	else: gone_t = -1.0
	bridge_.rotation.z = a if gone_t < 0.0 else 0.35 * gone_t; bridge_.position = Vector3(-128.0, 2.0 - 8.0 * maxf(0.0, gone_t) * maxf(0.0, gone_t), 0)
	lift_.visible = near and R.lift.on; lift_.position = Vector3(-96.5, R.lift.r.end.y, 0); weight_.visible = near and not (way.weight_t >= 9.0 and way.falling) and way.ride < 0.0; weight_.position = Vector3((W.WEIGHT.x0 + W.WEIGHT.x1) / 2, W.WEIGHT.y + W.WEIGHT.h - W.fallen_(maxf(0.0, way.weight_t), 8.0) if way.weight_t < 9.0 else 26.5 + W.WEIGHT.h, -3.4 if way.weight_t >= 9.0 else 0.0)
	for k in bit: _piece(bit[k], R[k], near, dt, k)
	for k in frame.size(): var f: MeshInstance3D = frame[k]; var y := 2.0 + 7.4 * k; var down: bool = way.falling and way.front > y + 6.0 and k > 0 or way.ride >= 0.0 and k > 1; _drop(f, "f%d" % k, down, Vector3(-108.0, y, 0), near, dt, k)
	var r: Rect2 = R.top.r; top_.visible = _near(r.get_center().x, 14.0); var t: float = way.ride_u() if way.ride >= 0.0 else 0.0; top_.position = Vector3(r.get_center().x, r.end.y + 0.05 * sin(clock * 50.0) * R.top.shake, 0); top_.rotation = Vector3(0.03 * sin(t * 9.0) * sin(PI * t), 0, -0.075 * sin(PI * t) + 0.02 * sin(clock * 5.0) * sin(PI * t))
	if way.on: _shears(); _ropes(); _dust(dt)
	else: for k in shear: shear[k].n.visible = false
func _piece(n: Node3D, b, near: bool, dt: float, k: String) -> void: _drop(n, k, not b.on, Vector3(b.r.get_center().x, b.r.end.y, 0), near, dt, int(b.r.position.x)); if b.on and b.shake > 0.0: n.position += Vector3(0.03 * sin(clock * 61.0), 0.06 * sin(clock * 55.0 + b.r.position.x), 0) * b.shake
func _drop(n: Node3D, k: String, down: bool, home: Vector3, near: bool, dt: float, i: int) -> void:
	if not down: fell.erase(k); n.position = home; n.rotation = Vector3.ZERO; n.visible = near and absf(home.y - P.eye.y) < 34.0; return
	fell[k] = fell.get(k, 0.0) + dt; var t: float = fell[k]; n.visible = near and t < 3.0; n.position = home + Vector3(0.9 * t * (1.0 if i % 2 else -1.0), -6.5 * t * t, -1.2 * t); n.rotation = Vector3(0.08 * t, 0, (0.20 if i % 2 else -0.26) * t)
## the tower goes: smoke and stones where it is being cut
func _dust(dt: float) -> void:
	var B = P.blasts.bits if P.blasts else null; if B == null or dt <= 0.0: return
	if way.falling and way.front < W.FRONT.top - 0.2 and randf() < dt * 9.0: B.dust(Vector2(randf_range(-128.0, -88.0), way.front + randf_range(-4.0, 0.0)), 3, 5.0, 2.6, Color(0.88, 0.92, 0.98, 0.45))
	if way.ride > 0.0 and way.ride < W.RIDE.t + W.RIDE.wait and randf() < dt * 16.0:
		var r: Rect2 = way.road.top.r; B.dust(Vector2(r.position.x + randf() * r.size.x, r.position.y - 3.0 - randf() * 3.0), 3, 6.0, 2.8, Color(0.88, 0.92, 0.98, 0.5)); if P.marks: P.marks.debris(Vector2(r.position.x + randf() * r.size.x, r.position.y - 3.0), 1, 6.0, Color(0.62, 0.66, 0.74), 0.2, Vector2(-0.2, 1.0), 0.3)
## how it looks: x = the slit he has cut into the sky, y = how heavy the clouds are, z = white
func mood() -> Vector3:
	var s = P.s; if s.at == 0 and way.on: return Vector3(0.12 + 0.75 * way.prog(), 0.0, 0.0)
	return Vector3(1.0, 0.12, 0.0)
