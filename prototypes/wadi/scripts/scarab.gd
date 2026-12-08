## One scarab of the swarm. It finds its way with Godot's NavigationServer (Recast navmesh + RVO avoidance),
## keeps to the ground of the Terrain3D heightmap and scuttles on six legs animated in code.
extends Node3D

signal died(scarab)

var terrain: Node            # Terrain3D
var target: Node3D
var speed := 5.5
var size := 1.0
var alive := true
var agent: NavigationAgent3D
var legs: Array[Node3D] = []
var phase := randf() * TAU
var _vel := Vector3.ZERO

static var _body_mesh: Mesh
static var _leg_mesh: Mesh
static var _mat: StandardMaterial3D


static func _make_assets() -> void:
	if _body_mesh:
		return
	var sm := SphereMesh.new()
	sm.radius = 0.32
	sm.height = 0.34
	sm.radial_segments = 16
	sm.rings = 8
	_body_mesh = sm
	var cm := CapsuleMesh.new()
	cm.radius = 0.035
	cm.height = 0.42
	cm.radial_segments = 6
	_leg_mesh = cm
	_mat = StandardMaterial3D.new()
	_mat.albedo_color = Color(0.05, 0.22, 0.2)
	_mat.metallic = 0.85
	_mat.roughness = 0.28
	_mat.emission_enabled = true
	_mat.emission = Color(0.1, 0.9, 0.7)
	_mat.emission_energy_multiplier = 0.25


func _ready() -> void:
	_make_assets()
	var body := MeshInstance3D.new()
	body.mesh = _body_mesh
	body.material_override = _mat
	body.scale = Vector3(1.0, 0.8, 1.45)
	body.position.y = 0.2
	add_child(body)
	var head := MeshInstance3D.new()
	head.mesh = _body_mesh
	head.material_override = _mat
	head.scale = Vector3(0.5, 0.45, 0.45)
	head.position = Vector3(0, 0.18, -0.48)
	add_child(head)
	for i in 6:
		var pivot := Node3D.new()
		var side := -1.0 if i < 3 else 1.0
		pivot.position = Vector3(side * 0.22, 0.17, -0.22 + (i % 3) * 0.22)
		var leg := MeshInstance3D.new()
		leg.mesh = _leg_mesh
		leg.material_override = _mat
		leg.rotation.z = side * 1.1
		leg.position = Vector3(side * 0.18, -0.06, 0)
		pivot.add_child(leg)
		add_child(pivot)
		legs.append(pivot)
	agent = NavigationAgent3D.new()
	agent.radius = 0.45
	agent.height = 0.5
	agent.max_speed = speed
	agent.avoidance_enabled = true
	agent.neighbor_distance = 4.0
	agent.path_desired_distance = 1.0
	agent.target_desired_distance = 1.2
	add_child(agent)
	agent.velocity_computed.connect(_on_safe_velocity)


func _physics_process(delta: float) -> void:
	if not alive:
		return
	if target and Engine.get_physics_frames() % 15 == (get_instance_id() % 15):
		agent.target_position = target.global_position
	var next := agent.get_next_path_position()
	var dir := next - global_position
	dir.y = 0
	var want := dir.normalized() * speed if dir.length() > 0.05 else Vector3.ZERO
	if target and global_position.distance_to(target.global_position) < 2.2:
		want = Vector3.ZERO
	agent.velocity = want
	_move(delta)


func _on_safe_velocity(v: Vector3) -> void:
	_vel = v


func _move(delta: float) -> void:
	var p := global_position + _vel * delta
	if terrain:
		var h: float = terrain.data.get_height(p)
		if not is_nan(h):
			p.y = h
	global_position = p
	if _vel.length() > 0.2:
		var look := global_position - Vector3(_vel.x, 0, _vel.z)
		var t := global_transform.looking_at(look, Vector3.UP)
		global_transform = global_transform.interpolate_with(t, clampf(delta * 10.0, 0, 1))
		scale = Vector3.ONE * size
	phase += delta * (6.0 + _vel.length() * 3.0)
	for i in legs.size():
		var s := 1.0 if (i % 2 == 0) else -1.0
		legs[i].rotation.y = sin(phase) * 0.6 * s
		legs[i].rotation.x = maxf(0.0, cos(phase) * s) * 0.35


func kill(from: Vector3) -> void:
	if not alive:
		return
	alive = false
	died.emit(self)
	var away := (global_position - from)
	away.y = 0
	var tw := create_tween().set_parallel()
	tw.tween_property(self, "global_position", global_position + away.normalized() * 3.0 + Vector3.UP * 2.5, 0.35)
	tw.tween_property(self, "rotation", rotation + Vector3(randf() * 8, randf() * 8, randf() * 8), 0.7)
	tw.tween_property(self, "scale", Vector3.ONE * 0.01, 0.7).set_delay(0.3)
	tw.chain().tween_callback(queue_free)
