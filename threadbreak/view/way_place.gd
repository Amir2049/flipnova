extends Node3D
# THE WAY TO HIM, seen (12.0, rules: sim/way.gd): roofs, the cranes whose hooks he swings on, the bridge, the tower that comes down behind him, his red lines across the road, and SEVER himself, far off, again and again. Child of view/rift_place.gd (P). Only reads.
const Real := preload("res://view/real.gd"); const W := preload("res://sim/way.gd"); const SEE := 74.0
var P; var way; var roof_ := []; var crane_ := []; var block_ := []; var bridge_: Node3D; var bit_ := []; var tower_: MeshInstance3D; var clock := 0.0; var hum := 0.0; var fell := {}; var bridge_t := -1.0; var ledge_: MeshInstance3D; var struck := 0.0
## what sim/duel.gd Sever is for view/sever.gd, when he only stands and looks
class Far:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var face := -1.0; var st := "drift"; var t := 1.0; var hit_t := 9.0; var until := 9.0; var k := ""; var hp := 1.0; var HP := 1.0; var n := 0
var far := Far.new(); var spot := -1
## [seen from x, to x, where he stands: x, y, depth]
const SPOTS := [[-704.0, -632.0, Vector3(-648.0, 15.5, -34.0)], [-500.0, -452.0, Vector3(-444.0, 17.0, -30.0)], [-440.0, -396.0, Vector3(-396.0, 21.0, -36.0)], [-316.0, -262.0, Vector3(-270.0, 20.0, -32.0)]]
func build(place) -> void:
	P = place; way = P.s.way; var m: ShaderMaterial = P.cloth_m.roof
	for i in W.ROOFS.size(): var q: Array = W.ROOFS[i]; roof_.append(_n(Real.roof(q[1] - q[0], i + 21), m, Vector3((q[0] + q[1]) / 2, q[2], 0)))
	for i in W.BLOCKS.size(): var q: Array = W.BLOCKS[i]; block_.append(_n(Real.crate(Vector2(q[1] - q[0], q[3] - q[2]), i), m, Vector3((q[0] + q[1]) / 2, q[3], 0)))
	bridge_ = _n(Real.bridge(W.BRIDGE[1] - W.BRIDGE[0]), m, Vector3((W.BRIDGE[0] + W.BRIDGE[1]) / 2, W.BRIDGE[2], 0))
	for i in W.TOWER.floors.size(): var q: Array = W.TOWER.floors[i]; bit_.append(_n(Real.piece(q[1] - q[0], i + 3, 8.0), m, Vector3((q[0] + q[1]) / 2, q[2], 0)))
	var L := []; for q in W.RINGS: if L.is_empty() or q[0] - L[-1][-1][0] > 20.0: L.append([q])      # rings that stand near each other hang on one crane
	else: L[-1].append(q)
	for q in L: var top := 0.0; for r in q: top = maxf(top, r[1]); if r == q[-1]: crane_.append(_n(crane(q, top + 5.5), m, Vector3(q[0][0], top + 5.5, 0)))
	tower_ = _n(Real.tower(4, Color(0.45, 0.45, 0.3, 0.13)), P.rcloth({"lit": 1.0, "mist": 0.1, "cutu": Vector4(0, 1, -400, 0)}), Vector3.ZERO); tower_.visible = false; tower_.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for q in SPOTS: var s := 1.0; P.tall.append({"k": 2, "p": Vector3(q[2].x, q[2].y - 0.75 - 62.7 * s, q[2].z - 5.2), "s": s, "h": 62.0 * s, "cut": false, "keep": true, "c": Color(0.35, 0.5, 0.2, 0.4), "n": Vector2.UP, "off": 0.0, "t": -1.0, "w": 0.0})
func _n(mesh: Mesh, m: Material, at: Vector3) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = m; n.position = at; n.custom_aabb = mesh.get_aabb().grow(4.0); add_child(n); return n
## a tower crane: its arm lies behind the road, from it hang the hooks. The foot is somewhere below in the street
static func crane(R: Array, y: float) -> ArrayMesh:
	var m := Real.Made.new(); var x0: float = R[0][0]; var a := -7.0; var b: float = R[-1][0] - x0 + 12.0; var g := Color(0.62, 0.68, 0.80); var mast := a + 3.0; var z := -1.4; var n := int((b - a) / 2.4)
	for s in [-0.6, 0.6]: m.rod(Vector3(a, 0, z + s), Vector3(b, 0, z + s), 0.075, 23, g, 5)
	m.rod(Vector3(a, 1.3, z), Vector3(b, 1.0, z), 0.09, 23, g, 5); for i in n: var p := a + (b - a) * i / n; var q := a + (b - a) * (i + 0.5) / n; var r := a + (b - a) * (i + 1.0) / n; for s in [-0.6, 0.6]: m.rod(Vector3(p, 0, z + s), Vector3(q, 1.2, z), 0.035, 23, g, 4); m.rod(Vector3(q, 1.2, z), Vector3(r, 0, z + s), 0.035, 23, g, 4)
	m.box(Vector3(mast, 1.2, z - 0.2), Vector3(1.9, 2.3, 1.8), 24, 23, Color(0.45, 0.52, 0.66), 0.5); m.box(Vector3(a - 1.6, 0.2, z), Vector3(2.4, 1.9, 1.6), 21, 21, g, 0.6); m.rod(Vector3(mast, 2.3, z), Vector3(mast, 6.0, z), 0.12, 23, g, 5); m.rod(Vector3(mast, 6.0, z), Vector3(b - 3.0, 1.1, z), 0.03, 23, g, 4); m.rod(Vector3(mast, 6.0, z), Vector3(a - 1.0, 1.0, z), 0.03, 23, g, 4); m.box(Vector3(mast, 6.2, z), Vector3(0.24, 0.3, 0.24), 30, 30, Color(1.0, 0.10, 0.08, 1.0))
	for s in [Vector2(-0.8, -0.8), Vector2(0.8, -0.8), Vector2(-0.8, 0.8), Vector2(0.8, 0.8)]: m.rod(Vector3(mast + s.x, -60.0, z - 5.2 + s.y), Vector3(mast + s.x, 0.0, z - 5.2 + s.y), 0.10, 23, g, 5)
	for i in 24: var h := -2.4 * i; var s := 1.0 if i % 2 else -1.0; m.rod(Vector3(mast - 0.8 * s, h, z - 4.4), Vector3(mast + 0.8 * s, h - 2.4, z - 4.4), 0.045, 23, g, 4)
	m.box(Vector3(mast, -0.3, z - 2.6), Vector3(1.4, 0.5, 6.6), 23, 23, g, 0.4)
	for r in R:
		if r[0] == W.HANGER: continue
		var x: float = r[0] - x0; var ry: float = r[1] - y; for s in [-0.12, 0.12]: m.rod(Vector3(x + s, 0, z * 0.4 - 0.5), Vector3(x + s, ry + 1.15, 0), 0.022, 23, g, 4)
		m.box(Vector3(x, 0.0, z * 0.4 - 0.5), Vector3(1.3, 0.25, 1.5), 23, 23, g, 0.4); m.box(Vector3(x, ry + 0.95, 0), Vector3(0.42, 0.55, 0.30), 24, 24, Color(0.45, 0.52, 0.66), 0.5); for i in 14: var u := TAU * i / 14.0; var v := TAU * (i + 1) / 14.0; m.rod(Vector3(x + sin(u) * 0.55, ry + cos(u) * 0.55, 0), Vector3(x + sin(v) * 0.55, ry + cos(v) * 0.55, 0), 0.075, 30, Color(0.30, 0.85, 1.0, 0.5), 5)
	return m.done()
func fresh() -> void: fell.clear(); bridge_t = -1.0; spot = -1; struck = 0.0; for q in P.tall: if q.has("keep"): q.cut = false
## he on the way: who stands there instead of the one of the rules
func him(real_):
	if not way.on or way.shade: P.him.base_z = 0.0; return real_
	var x: float = P.s.pl_.p.x if P.s.pl_ else 0.0; spot = -1; for i in SPOTS.size(): if x > SPOTS[i][0] and x < SPOTS[i][1]: spot = i
	if spot >= 0: var q: Vector3 = SPOTS[spot][2]; far.p = Vector2(q.x, q.y); far.face = signf(x - q.x) if absf(x - q.x) > 2.0 else far.face; P.him.base_z = q.z
	else: var o: Dictionary = P.s.PLACES[0]; far.p = Vector2(o.him[0], o.him[1]); far.face = -1.0; P.him.base_z = 0.0      # at the end he waits on his own roof
	far.t += 0.016; return far
func _near(x: float, half := 0.0) -> bool: return absf(x - P.eye.x) < SEE + half
func tick(dt: float) -> void:
	var on: bool = P.s.at == 0 and not P.home() and P.eye.x < 40.0; visible = on; if not on: return
	clock += dt; var x: float = P.s.pl_.p.x if P.s.pl_ else 0.0
	for i in roof_.size(): roof_[i].visible = _near(roof_[i].position.x, 22.0)
	for n in block_ + crane_: n.visible = _near(n.position.x, 20.0)
	# the bridge: it trembles, then its two halves are gone
	var b = way.bridge; if b: bridge_.visible = _near(bridge_.position.x, 10.0) and (b.on or bridge_t >= 0.0 and bridge_t < 3.0); if b.on: bridge_t = -1.0; bridge_.position = Vector3(-450.0, W.BRIDGE[2] + 0.05 * sin(clock * 60.0) * b.shake, 0); bridge_.rotation.z = 0.006 * sin(clock * 47.0) * b.shake
	if b and not b.on: bridge_t = maxf(0.0, bridge_t) + dt; bridge_.position = Vector3(-450.0, W.BRIDGE[2] - 9.0 * bridge_t * bridge_t, -1.2 * bridge_t); bridge_.rotation.z = -0.55 * bridge_t
	for i in bit_.size():
		var n: MeshInstance3D = bit_[i]; var q = way.bits[i]; var home := Vector3((W.TOWER.floors[i][0] + W.TOWER.floors[i][1]) / 2, W.TOWER.floors[i][2], 0); if q.on: fell.erase(i); n.position = home + Vector3(0, 0.07 * sin(clock * 55.0 + i) * q.shake, 0); n.rotation = Vector3(0, 0, 0.01 * sin(clock * 40.0) * q.shake); n.visible = _near(home.x, 10.0)
		else: fell[i] = fell.get(i, 0.0) + dt; var t: float = fell[i]; n.visible = t < 2.6 and _near(home.x, 10.0); n.position = home + Vector3(0.6 * t, -7.0 * t * t, -0.8 * t); n.rotation = Vector3(0.10 * t, 0, -0.35 * t)
	_tower(dt, x); _walls(dt); struck = maxf(0.0, struck - dt)
## it topples along the road: where it meets the height of the road is `front` of the rules
func _tower(dt: float, x: float) -> void:
	var on: bool = way.falling or x > -316.0 and x < -262.0 and not way.cuts.has("tower"); tower_.visible = on or way.front > -200.0 and x < -120.0 and x > -215.0; if not tower_.visible: return
	var u := clampf((way.front - W.TOWER.from + 14.0) / 105.0, 0.0, 1.0) if way.falling else 1.0 if way.front > -200.0 else 0.0; var a := lerpf(1.42, 0.50, pow(u, 0.7)); var d := Vector3(cos(a), sin(a), 0); var at := Vector3(way.front if way.falling or u > 0.0 else W.TOWER.from - 14.0, 1.0, -22.0); var s := 1.45; var up := 62.0 if u <= 0.0 else 46.0 * s
	tower_.transform = Transform3D(Basis(Vector3.BACK, a - PI / 2).scaled(Vector3.ONE * s), at + d * (up - 66.0 * s) * (1.0 if u > 0.0 else 0.4) + Vector3(0, 0.12 * sin(clock * 38.0) * float(way.falling), 0))
	if way.falling and P.blasts and dt > 0.0:
		if randf() < dt * 11.0: P.blasts.put(1, Vector3(way.front + randf_range(-5.0, 2.0), randf_range(-6.0, 5.0), -4.0), 2.5 + randf() * 3.0, 1.6, 0.0, 0.0, Vector3(1.6, 1.4, 0))
		if randf() < dt * 6.0: struck = 0.2; P.marks.debris(Vector2(way.front + randf() * 9.0, 14.0 + randf() * 5.0), 2, 5.0, Color(0.42, 0.44, 0.5), 0.2, Vector2(0.4, -0.6), 0.34) if P.marks else null
## where he has said NO: red lines stand across the road
func _walls(_dt: float) -> void:
	var L := []; if way.gate.on: L.append([way.gate.r.position.x + 0.25, W.FIGHT.y]); L.append([W.FIGHT.x0 - 0.6, W.FIGHT.y])
	for g in way.walls: if g.on: L.append([g.r.position.x + 0.25, 1.0])
	for q in L: if absf(q[0] - P.eye.x) < 50.0:
		for i in 6: var o := (i - 2.5) * 0.22; var a := 0.55 + 0.35 * sin(clock * (7.0 + i) + i * 1.9); P.ribbon(P.cut_im, [Vector2(q[0] + o, q[1] - 0.1), Vector2(q[0] + o * 0.8 + 0.05 * sin(clock * 9.0 + i), q[1] + 6.0), Vector2(q[0] + o * 1.2, q[1] + 16.0)], func(_k): return 0.045 if i % 2 else 0.09, Color(1.0, 0.14, 0.24, a), P.line_m[0 if i % 2 else 1], 0.2 - 0.3 * i)
## how it looks: x = the slit he has cut into the sky, y = how heavy the clouds are, z = white
func mood() -> Vector3:
	var u := clampf((P.eye.x + 704.0) / 690.0, 0.0, 1.0); var s = P.s; if s.at == 0 and P.eye.x < -4.0: return Vector3(clampf((u - 0.3) / 0.7, 0.0, 1.0) * 0.85, 0.15 + 0.35 * u, 0.0)
	return Vector3(1.0, 0.55, 0.0)
