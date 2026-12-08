## The temple ruins as voxels (godot_voxel). A list of boxes in voxel coordinates, filled block by block.
## Voxel types: 0 air, 1..3 sandstone in three tones, laid in horizontal courses like real masonry.
extends VoxelGeneratorScript

var boxes: Array = []   # [Vector3i min, Vector3i max (exclusive), int type]; later boxes overwrite earlier ones


func _init() -> void:
	_build()


func _course(y: int) -> int:
	return 1 + int(y / 2) % 3


func _add(a: Vector3i, b: Vector3i, t: int) -> void:
	boxes.append([a, b, t])


func _build() -> void:
	# stepped plinth
	for s in 3:
		_add(Vector3i(-64 + s * 3, s, -44 + s * 3), Vector3i(64 - s * 3, s + 1, 44 - s * 3), 1 + s % 3)
	# two pylons framing the gate, battered (they lean in as they rise)
	for y in range(3, 40):
		var lean := int((y - 3) / 5)
		for side in [-1, 1]:
			var x0: int = 13 if side > 0 else -54 + lean
			var x1: int = 54 - lean if side > 0 else -13
			_add(Vector3i(x0, y, 24 + lean / 2), Vector3i(x1, y + 1, 38 - lean / 2), _course(y))
	# the lintel over the gate, broken on one side
	_add(Vector3i(-15, 31, 26), Vector3i(15, 36, 36), 2)
	_add(Vector3i(4, 31, 26), Vector3i(11, 36, 36), 0)
	# side walls, worn down
	for side in [-1, 1]:
		var x: int = 58 if side > 0 else -60
		_add(Vector3i(x, 3, -40), Vector3i(x + 2, 14, 24), 3)
	# erosion: deterministic bites out of every top edge
	var rng := RandomNumberGenerator.new()
	rng.seed = 2049
	for i in 90:
		var p := Vector3i(rng.randi_range(-60, 58), rng.randi_range(8, 40), rng.randi_range(-40, 36))
		var s := Vector3i(rng.randi_range(2, 6), rng.randi_range(2, 7), rng.randi_range(2, 6))
		_add(p, p + s, 0)


func _get_used_channels_mask() -> int:
	return 1 << VoxelBuffer.CHANNEL_TYPE


func _generate_block(out_buffer: VoxelBuffer, origin: Vector3i, lod: int) -> void:
	if lod != 0:
		return
	var size := out_buffer.get_size()
	var bmax := origin + size
	for b in boxes:
		var a: Vector3i = b[0]
		var c: Vector3i = b[1]
		var lo := Vector3i(maxi(a.x, origin.x), maxi(a.y, origin.y), maxi(a.z, origin.z))
		var hi := Vector3i(mini(c.x, bmax.x), mini(c.y, bmax.y), mini(c.z, bmax.z))
		if lo.x >= hi.x or lo.y >= hi.y or lo.z >= hi.z:
			continue
		out_buffer.fill_area(b[2], lo - origin, hi - origin, VoxelBuffer.CHANNEL_TYPE)
