extends RefCounted
# A WAY MADE FROM A NUMBER. The same number gives the same way on every machine: whole-number dice, and only + - * on the results. Pieces are put one after another; each asks for one thing and ends on a floor where he comes back if he falls.
# Fairness is not promised here, it is checked: tests/run.gd -- tracks lets the pilot and unsteady hands run hundreds of them, and only those that passed are in tracks.gd.
const DEEP := 14.0
var w; var r := RandomNumberGenerator.new(); var x := 0.0; var y := 0.0
func d(a: int, b: int) -> float: return r.randi_range(a, b) * 0.5      # halves of a metre
func floor_(l: float, deep := DEEP): var s = w.box(x, x + l, y - deep, y); x += l; return s
func check(at: float) -> void: w.checks.append(Vector2(at, y))

static func make(world, seed_: int) -> void:
	var t := new(); t.w = world; t.r.seed = seed_ * 7919 + 13; t._make()
func _make() -> void:
	w.arena = false; w.checks.clear(); w.hints = []; x = -14; w.box(-17, -14, -DEEP, 26); floor_(34 + d(0, 6)); w.checks.append(Vector2(-6, 0))
	var kinds := ["hops", "swing", "chain", "up", "fork", "drop", "gate", "stairs"]; var bag := []; var last := ""; var plan := ["swing"]
	while plan.size() < 9:
		if bag.is_empty(): bag = kinds.duplicate()
		var k: int = r.randi_range(0, bag.size() - 1); var q: String = bag[k]
		if q == last or q == "up" and y > 24 or q == "drop" and plan.size() < 2: if bag.size() > 1: continue
		bag.remove_at(k); plan.append(q); last = q
	plan.append("chain")
	for q in plan: w.pieces.append([x, q]); call("_" + q)
	# home straight
	floor_(14); w.finish = x - 4.0; floor_(16); w.box(x, x + 3, y - DEEP, y + 30); w.x_end = x + 3
func _hops() -> void:
	for i in r.randi_range(2, 3): x += d(6, 9); y += d(-4, 3); floor_(d(11, 17), 5.0 if i < 2 else DEEP); if i == 0: check(x - 4)
	floor_(4)
func _swing() -> void:
	x += d(14, 15); w.anchor(x, y + 9 + d(0, 1)); x += d(14, 16); y += d(-4, 3); check(x + 2.5); floor_(d(20, 26))
func _chain() -> void:
	var n := r.randi_range(2, 3); x += d(14, 15); var h := y + 9.0 + d(0, 1)
	for i in n:
		w.anchor(x, h); if i < n - 1: var g := d(21, 24); w.box(x + g * 0.5 - 2.5, x + g * 0.5 + 3.0, y - 6.5, y - 3.0); x += g; h += d(-2, 3)      # between two threads a block to come down on: a slip costs time, not the way
	x += d(16, 18); y = maxf(0, h - 9.0 + d(-4, 1)); check(x + 2.5); floor_(d(20, 24))
func _up() -> void:
	var h := d(14, 22); x += 0; floor_(6); if h > 8.0: var s = w.box(x, x + 3.5, y, y + 2.0); s.kind = "solid"
	floor_(8.5); w.anchor(x - 1.8, y + h + 3.5).zip = true; y += h; check(x + 2.5); floor_(d(22, 28), h + DEEP)
func _fork() -> void:      # up on the threads: quick. Down on the blocks: sure. Who falls from above lands below.
	var x0 := x; var n := 3; var ax := x + d(14, 15); for i in n: w.anchor(ax, y + 9.0 + d(0, 1)); ax += d(21, 23)
	var end := ax - 3.0; var y0 := y; x = x0 + 3; y = y0 - d(5, 8)
	while x < end - 7: floor_(d(9, 13), 4.0); x += d(5, 7)
	y = y0 - 2.0; x = end; check(x + 2.5); floor_(d(20, 24))
func _drop() -> void:
	var h := d(14, 24); if y - h < 0: h = maxf(y, 4.0) if y >= 4 else 4.0
	w.anchor(x + 8, y + 5.0); x += 3; y -= h; check(x + 4); floor_(d(32, 40))
func _gate() -> void:
	floor_(8); w.box(x - 3, x + 5, y + 6.0, y + 17); var g = w.box(x, x + 1, y, y + 6.0); g.kind = "gate"; g.hp = 1; check(x + 5); floor_(d(24, 30))
func _stairs() -> void:
	floor_(3); for i in r.randi_range(3, 4): x += d(2, 4); y += d(2, 3); var l := d(10, 14); w.box(x, x + l, y - 0.4, y, "thin"); x += l
	x += 2.5; y -= 1.0; check(x + 2.5); floor_(d(18, 22))
