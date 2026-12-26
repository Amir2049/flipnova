extends RefCounted
# Builds big still things out of small shapes: everything of one material and one stretch of the way becomes one mesh, so a phone draws dozens of things and not a thousand.
# Every vertex carries a colour for the metal shader: r = an edge that gets rubbed, g = dirt.
const EVERYWHERE := AABB(Vector3(-800, -200, -40), Vector3(1700, 460, 80))      # for meshes that are written anew every frame. Too small a box and they are simply not drawn there: 0.8 showed no thread on the roofs and the train because of that (tests/seen.gd)
const CHUNK := 26.0
# the works in nine colours (the owner's guide)
const NIGHT := Color("0B1420"); const STEEL := Color("243A49"); const MID := Color("536875"); const COPPER := Color("E88A42"); const LIGHT := Color("FFD29A"); const CYAN := Color("64F5FF"); const CREAM := Color("F2EBDD"); const DANGER := Color("FF5049"); const GOLD := Color("FFD35C")
var bag := {}                    # [chunk, material] -> SurfaceTool
static var cache := {}
static func _arr(m: PrimitiveMesh, wear := 0.0) -> ArrayMesh:
	var a := m.get_mesh_arrays(); var c := PackedColorArray(); c.resize(a[Mesh.ARRAY_VERTEX].size()); c.fill(Color(wear, 0, 0)); a[Mesh.ARRAY_COLOR] = c; a[Mesh.ARRAY_TANGENT] = null; a[Mesh.ARRAY_TEX_UV] = null; var o := ArrayMesh.new(); o.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return o
## a box whose edges are cut off a little: that thin strip catches the light and is where the paint goes first
func box(sx: float, sy: float, sz: float, cut := -1.0) -> Mesh:
	var k := "b%.2f,%.2f,%.2f,%.2f" % [sx, sy, sz, cut]; if cache.has(k): return cache[k]
	var low := minf(sx, minf(sy, sz)); if low < 0.14 and cut < 0: var m := BoxMesh.new(); m.size = Vector3(sx, sy, sz); cache[k] = _arr(m); return cache[k]
	var b := clampf(low * 0.10, 0.018, 0.075) if cut < 0 else cut; var h := Vector3(sx, sy, sz) / 2; var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for ax in 3: for s in [-1.0, 1.0]:      # six faces
		var n := Vector3.ZERO; n[ax] = s; var u := (ax + 1) % 3; var v := (ax + 2) % 3; var q := []
		for c in [[-1, -1], [1, -1], [1, 1], [-1, 1]]: var p := Vector3.ZERO; p[ax] = h[ax] * s; p[u] = (h[u] - b) * c[0]; p[v] = (h[v] - b) * c[1]; q.append(p)
		_quad(st, q, n, 0.0)
	if b > 0: for ax in 3: for s in [-1.0, 1.0]: for r in [-1.0, 1.0]:      # twelve strips
		var u := (ax + 1) % 3; var v := (ax + 2) % 3; var n := Vector3.ZERO; n[u] = s; n[v] = r; var q := []
		for c in [[-1, 0], [1, 0], [1, 1], [-1, 1]]: var p := Vector3.ZERO; p[ax] = (h[ax] - b) * c[0]; p[u] = (h[u] - (0.0 if c[1] == 0 else b)) * s; p[v] = (h[v] - (b if c[1] == 0 else 0.0)) * r; q.append(p)
		_quad(st, q, n.normalized(), 1.0)
	st.index(); cache[k] = st.commit(); return cache[k]      # with an index like the round shapes: append_from loses what has none next to what has one
func _quad(st: SurfaceTool, q: Array, n: Vector3, wear: float) -> void:
	var o := [0, 1, 2, 0, 2, 3] if (q[1] - q[0]).cross(q[2] - q[0]).dot(n) < 0 else [0, 2, 1, 0, 3, 2]
	for i in o: st.set_normal(n); st.set_color(Color(wear, 0, 0)); st.add_vertex(q[i])
func rod(r: float, h: float, seg := 8, top := -1.0) -> Mesh:
	var k := "c%.2f,%.2f,%d,%.2f" % [r, h, seg, top]; if not cache.has(k): var m := CylinderMesh.new(); m.bottom_radius = r; m.top_radius = r if top < 0 else top; m.height = h; m.radial_segments = seg; m.rings = 0; cache[k] = _arr(m)
	return cache[k]
func ring(r0: float, r1: float, seg := 24, thick := 6) -> Mesh:
	var k := "t%.2f,%.2f,%d,%d" % [r0, r1, seg, thick]; if not cache.has(k): var m := TorusMesh.new(); m.inner_radius = r0; m.outer_radius = r1; m.rings = seg; m.ring_segments = thick; cache[k] = _arr(m, 0.35)
	return cache[k]
func ball(r: float, seg := 12) -> Mesh:
	var k := "s%.2f,%d" % [r, seg]; if not cache.has(k): var m := SphereMesh.new(); m.radius = r; m.height = r * 2; m.radial_segments = seg; m.rings = seg / 2; cache[k] = _arr(m)
	return cache[k]
func _tool(x: float, mat: Material) -> SurfaceTool:
	var k := [int(floor(x / CHUNK)), mat]; if not bag.has(k): var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); bag[k] = st
	return bag[k]
func add(mesh: Mesh, at: Vector3, mat: Material, turn := Vector3.ZERO) -> void: _tool(at.x, mat).append_from(mesh, 0, Transform3D(Basis.from_euler(turn), at))
## a rod from a to b
func bar(a: Vector3, b: Vector3, r: float, mat: Material, seg := 6) -> void:
	var d := b - a; var l := d.length(); if l < 0.01: return
	var y := d / l; var x := y.cross(Vector3(0, 0, 1)); if x.length() < 0.01: x = Vector3(1, 0, 0)
	x = x.normalized(); _tool(a.x, mat).append_from(rod(r, 1.0, seg), 0, Transform3D(Basis(x, y * l, x.cross(y)), (a + b) * 0.5))
## a square beam from a to b, for trusses
func beam(a: Vector3, b: Vector3, w: float, mat: Material) -> void:
	var d := b - a; var l := d.length(); var y := d / l; var x := y.cross(Vector3(0, 0, 1)); if x.length() < 0.01: x = Vector3(1, 0, 0)
	x = x.normalized(); _tool(a.x, mat).append_from(box(w, 1.0, w, 0.0), 0, Transform3D(Basis(x, y * l, x.cross(y)), (a + b) * 0.5))
func done(into: Node3D, shadows := true, layer := 1) -> void:
	for k in bag: var m := MeshInstance3D.new(); m.mesh = bag[k].commit(); m.material_override = k[1]; m.layers = layer; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.set_meta("x", (k[0] + 0.5) * CHUNK); into.add_child(m)
	bag.clear()
static func lamp(c: Color, e := 2.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0, 0, 0); m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = e; m.roughness = 1; return m
static func flat(c: Color, rough := 0.7, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal; return m
