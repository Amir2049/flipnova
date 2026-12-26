extends RefCounted
# Builds big still things out of small shapes: everything of one material and one stretch of the way becomes one mesh, so a phone draws dozens of things and not a thousand.
const CHUNK := 26.0
var bag := {}                    # [chunk, material] -> SurfaceTool
var cache := {}
func box(sx: float, sy: float, sz: float) -> Mesh:
	var k := "b%.2f,%.2f,%.2f" % [sx, sy, sz]; if not cache.has(k): var m := BoxMesh.new(); m.size = Vector3(sx, sy, sz); cache[k] = m
	return cache[k]
func rod(r: float, h: float, seg := 8, top := -1.0) -> Mesh:
	var k := "c%.2f,%.2f,%d,%.2f" % [r, h, seg, top]; if not cache.has(k): var m := CylinderMesh.new(); m.bottom_radius = r; m.top_radius = r if top < 0 else top; m.height = h; m.radial_segments = seg; m.rings = 0; cache[k] = m
	return cache[k]
func ring(r0: float, r1: float, seg := 24) -> Mesh:
	var k := "t%.2f,%.2f,%d" % [r0, r1, seg]; if not cache.has(k): var m := TorusMesh.new(); m.inner_radius = r0; m.outer_radius = r1; m.rings = seg; m.ring_segments = 6; cache[k] = m
	return cache[k]
func add(mesh: Mesh, at: Vector3, mat: Material, turn := Vector3.ZERO) -> void:
	var k := [int(floor(at.x / CHUNK)), mat]; if not bag.has(k): var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); bag[k] = st
	bag[k].append_from(mesh, 0, Transform3D(Basis.from_euler(turn), at))
## a rod from a to b
func bar(a: Vector3, b: Vector3, r: float, mat: Material, seg := 6) -> void:
	var d := b - a; var l := d.length(); if l < 0.01: return
	var y := d / l; var x := y.cross(Vector3(0, 0, 1)); if x.length() < 0.01: x = Vector3(1, 0, 0)
	x = x.normalized(); var k := [int(floor(a.x / CHUNK)), mat]; if not bag.has(k): var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); bag[k] = st
	bag[k].append_from(rod(r, 1.0, seg), 0, Transform3D(Basis(x, y * l, x.cross(y)), (a + b) * 0.5))
func done(into: Node3D, shadows := true) -> void:
	for k in bag: var m := MeshInstance3D.new(); m.mesh = bag[k].commit(); m.material_override = k[1]; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; into.add_child(m)
	bag.clear()
static func lamp(c: Color, e := 2.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0, 0, 0); m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = e; m.roughness = 1; return m
static func flat(c: Color, rough := 0.7, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal; return m
